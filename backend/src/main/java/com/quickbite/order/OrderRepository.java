package com.quickbite.order;

import com.quickbite.order.OrderDtos.Order;
import com.quickbite.order.OrderDtos.OrderItem;
import com.quickbite.order.OrderDtos.PaymentAttempt;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class OrderRepository {
    private final JdbcTemplate jdbc;
    public OrderRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record ItemSnapshot(long id, String name, BigDecimal price, int stock, boolean available, boolean active) {}
    public Optional<ItemSnapshot> itemForCheckout(long id) {
        return jdbc.query("""
                SELECT i.food_item_id, i.item_name, i.price, i.stock_quantity, i.is_available, i.active
                FROM food_item i JOIN food_category c ON c.category_id = i.category_id
                WHERE i.food_item_id = ? AND c.active = TRUE FOR UPDATE OF i
                """, (rs, row) -> new ItemSnapshot(rs.getLong(1), rs.getString(2), rs.getBigDecimal(3),
                rs.getInt(4), rs.getBoolean(5), rs.getBoolean(6)), id).stream().findFirst();
    }

    public long createPending(long customerId, String address, BigDecimal total) {
        return jdbc.queryForObject("""
                INSERT INTO food_order(customer_id, delivery_address, order_status, total_amount)
                VALUES (?, ?, 'PENDING_PAYMENT', ?) RETURNING order_id
                """, Long.class, customerId, address, total);
    }
    public void addItem(long orderId, long itemId, int quantity, BigDecimal price) {
        jdbc.update("INSERT INTO order_item(order_id, food_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)", orderId, itemId, quantity, price);
    }
    public Optional<BigDecimal> customerPendingOrder(long orderId, long customerId) {
        return jdbc.query("SELECT total_amount FROM food_order WHERE order_id = ? AND customer_id = ? AND order_status = 'PENDING_PAYMENT' FOR UPDATE",
                (rs, row) -> rs.getBigDecimal(1), orderId, customerId).stream().findFirst();
    }
    public Optional<String> statusForCustomer(long orderId, long customerId) {
        return jdbc.query("SELECT order_status FROM food_order WHERE order_id = ? AND customer_id = ? FOR UPDATE",
                (rs, row) -> rs.getString(1), orderId, customerId).stream().findFirst();
    }
    public List<Long> customerOrderIds(long customerId) {
        return jdbc.query("SELECT order_id FROM food_order WHERE customer_id = ? ORDER BY order_date DESC",
                (rs, row) -> rs.getLong(1), customerId);
    }
    public List<Long> adminOrderIds(String status) {
        if (status == null) return jdbc.query("""
                SELECT o.order_id FROM food_order o WHERE o.order_status IN ('PLACED','CONFIRMED','PREPARING','READY_FOR_PICKUP')
                  AND EXISTS (SELECT 1 FROM payment_attempt p WHERE p.order_id = o.order_id AND p.status = 'SUCCESS')
                ORDER BY o.order_date DESC
                """, (rs, row) -> rs.getLong(1));
        return jdbc.query("""
                SELECT o.order_id FROM food_order o WHERE o.order_status = ?
                  AND EXISTS (SELECT 1 FROM payment_attempt p WHERE p.order_id = o.order_id AND p.status = 'SUCCESS')
                ORDER BY o.order_date DESC
                """, (rs, row) -> rs.getLong(1), status);
    }
    public List<Long> assignedOrderIds(long partnerId) {
        return jdbc.query("SELECT order_id FROM food_order WHERE delivery_partner_id = ? ORDER BY order_date DESC",
                (rs, row) -> rs.getLong(1), partnerId);
    }
    public Optional<Order> customerOrder(long orderId, long customerId) {
        return order(orderId, "o.customer_id = ?", customerId);
    }
    public Optional<Order> adminOrder(long orderId) { return order(orderId, "TRUE"); }
    public Optional<Order> partnerOrder(long orderId, long partnerId) {
        return order(orderId, "o.delivery_partner_id = ?", partnerId);
    }
    private Optional<Order> order(long id, String filter, Object... args) {
        List<Object> params = new ArrayList<>(); params.add(id); java.util.Collections.addAll(params, args);
        List<Order> heads = jdbc.query("""
                SELECT o.order_id, o.customer_id, o.delivery_partner_id, o.delivery_address,
                       o.order_date, o.order_status, o.total_amount
                FROM food_order o WHERE o.order_id = ?
                """ + " AND " + filter,
                (rs, row) -> new Order(rs.getLong(1), rs.getLong(2), (Long) rs.getObject(3), rs.getString(4),
                        rs.getObject(5, OffsetDateTime.class), rs.getString(6), "INR", rs.getBigDecimal(7),
                        List.of(), List.of(), null), params.toArray());
        if (heads.isEmpty()) return Optional.empty();
        Order head = heads.get(0);
        List<OrderItem> items = jdbc.query("""
                SELECT oi.food_item_id, i.item_name, oi.quantity, oi.unit_price
                FROM order_item oi JOIN food_item i ON i.food_item_id = oi.food_item_id
                WHERE oi.order_id = ? ORDER BY i.item_name
                """, (rs, row) -> {
                    BigDecimal price = rs.getBigDecimal(4); int qty = rs.getInt(3);
                    return new OrderItem(rs.getLong(1), rs.getString(2), qty, price, price.multiply(BigDecimal.valueOf(qty)));
                }, id);
        List<PaymentAttempt> payments = jdbc.query("""
                SELECT payment_id, payment_method, status, transaction_reference, payment_date
                FROM payment_attempt WHERE order_id = ? ORDER BY payment_date
                """, (rs, row) -> new PaymentAttempt(rs.getLong(1), rs.getString(2), rs.getString(3),
                rs.getString(4), rs.getObject(5, OffsetDateTime.class)), id);
        return Optional.of(new Order(head.orderId(), head.customerId(), head.deliveryPartnerId(), head.deliveryAddress(),
                head.orderDate(), head.orderStatus(), head.currency(), head.totalAmount(), items, payments, head.message()));
    }

    public boolean updateStatus(long orderId, String expected, String next) {
        return jdbc.update("UPDATE food_order SET order_status = ? WHERE order_id = ? AND order_status = ?", next, orderId, expected) == 1;
    }
    public boolean assignPartner(long orderId, long partnerId) {
        return jdbc.update("UPDATE food_order SET delivery_partner_id = ? WHERE order_id = ? AND order_status = 'READY_FOR_PICKUP' AND delivery_partner_id IS NULL",
                partnerId, orderId) == 1;
    }
    public boolean lockAvailablePartner(long partnerId) {
        List<Long> active = jdbc.query("SELECT user_id FROM app_user WHERE user_id = ? AND role = 'DELIVERY_PARTNER' AND active = TRUE FOR UPDATE",
                (rs, row) -> rs.getLong(1), partnerId);
        return !active.isEmpty() && jdbc.queryForObject("""
                SELECT COUNT(*) FROM food_order WHERE delivery_partner_id = ? AND order_status IN ('READY_FOR_PICKUP', 'DISPATCHED')
                """, Integer.class, partnerId) == 0;
    }
    public boolean hasSuccessfulPayment(long orderId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM payment_attempt WHERE order_id = ? AND status = 'SUCCESS'", Integer.class, orderId) > 0;
    }
}
