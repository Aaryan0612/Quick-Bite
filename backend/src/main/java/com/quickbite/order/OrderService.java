package com.quickbite.order;

import com.quickbite.common.ApiException;
import com.quickbite.order.OrderDtos.CheckoutItem;
import com.quickbite.order.OrderDtos.CheckoutRequest;
import com.quickbite.order.OrderDtos.Order;
import com.quickbite.order.OrderDtos.PaymentResponse;
import com.quickbite.payment.PaymentProvider;
import com.quickbite.payment.PaymentAttemptStarter;
import com.quickbite.payment.PaymentAttemptRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final OrderRepository orders;
    private final PaymentAttemptRepository payments;
    private final PaymentProvider provider;
    private final PaymentAttemptStarter paymentStarter;
    public OrderService(OrderRepository orders, PaymentAttemptRepository payments, PaymentProvider provider,
                        PaymentAttemptStarter paymentStarter) {
        this.orders = orders; this.payments = payments; this.provider = provider; this.paymentStarter = paymentStarter;
    }

    @Transactional
    public Order checkout(long customerId, CheckoutRequest request) {
        if (request.items() == null || request.items().isEmpty()) throw ApiException.badRequest("Add at least one menu item.");
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (CheckoutItem item : request.items()) {
            if (item.quantity() <= 0) throw ApiException.badRequest("Item quantities must be positive.");
            try {
                quantities.merge(item.foodItemId(), item.quantity(), Math::addExact);
            } catch (ArithmeticException overflow) {
                throw ApiException.badRequest("Combined quantity is too large.");
            }
        }
        Map<Long, OrderRepository.ItemSnapshot> snapshots = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        for (var entry : quantities.entrySet()) {
            OrderRepository.ItemSnapshot item = orders.itemForCheckout(entry.getKey())
                    .orElseThrow(() -> ApiException.conflict("A selected menu item is unavailable."));
            if (!item.active() || !item.available()) throw ApiException.conflict(item.name() + " is unavailable.");
            if (entry.getValue() > item.stock()) throw ApiException.conflict("Requested quantity exceeds current stock for " + item.name() + ".");
            snapshots.put(item.id(), item);
            total = total.add(item.price().multiply(BigDecimal.valueOf(entry.getValue())));
        }
        long orderId = orders.createPending(customerId, request.deliveryAddress().trim(), total);
        snapshots.forEach((id, item) -> orders.addItem(orderId, id, quantities.get(id), item.price()));
        return customerOrder(orderId, customerId);
    }

    public Order customerOrder(long orderId, long customerId) {
        return orders.customerOrder(orderId, customerId).orElseThrow(() -> ApiException.notFound("Order not found."));
    }
    public List<Order> customerOrders(long customerId) { return orders.customerOrderIds(customerId).stream().map(id -> customerOrder(id, customerId)).toList(); }
    public List<Order> adminOrders(String status) {
        String normalized = status == null ? null : status.toUpperCase(Locale.ROOT);
        if (normalized != null && !List.of("PLACED", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP").contains(normalized))
            throw ApiException.badRequest("Unsupported paid-order queue status.");
        return orders.adminOrderIds(normalized).stream().map(id -> orders.adminOrder(id).orElseThrow()).toList();
    }
    public List<Order> partnerOrders(long partnerId) { return orders.assignedOrderIds(partnerId).stream().map(id -> orders.partnerOrder(id, partnerId).orElseThrow()).toList(); }

    @Transactional
    public Order cancel(long orderId, long customerId) {
        String current = orders.statusForCustomer(orderId, customerId).orElseThrow(() -> ApiException.notFound("Order not found."));
        if (!List.of("PLACED", "CONFIRMED").contains(current)) throw ApiException.conflict("This order can no longer be cancelled.");
        if (!orders.updateStatus(orderId, current, "CANCELLED")) throw ApiException.conflict("Order status changed; refresh and try again.");
        return customerOrder(orderId, customerId).withMessage("Any refund for this paid order is handled manually outside QuickBite.");
    }

    @Transactional
    public Order advanceAdminStatus(long orderId, String next) {
        Order order = orders.adminOrder(orderId).orElseThrow(() -> ApiException.notFound("Order not found."));
        String expected = switch (next) {
            case "CONFIRMED" -> "PLACED";
            case "PREPARING" -> "CONFIRMED";
            case "READY_FOR_PICKUP" -> "PREPARING";
            default -> throw ApiException.badRequest("Admin may set CONFIRMED, PREPARING or READY_FOR_PICKUP only.");
        };
        if (!order.orderStatus().equals(expected) || !orders.hasSuccessfulPayment(orderId)) throw ApiException.conflict("The requested order transition is not allowed.");
        if (!orders.updateStatus(orderId, expected, next)) throw ApiException.conflict("Order status changed; refresh and try again.");
        return orders.adminOrder(orderId).orElseThrow();
    }

    @Transactional
    public Order assignPartner(long orderId, long partnerId) {
        Order order = orders.adminOrder(orderId).orElseThrow(() -> ApiException.notFound("Order not found."));
        if (!"READY_FOR_PICKUP".equals(order.orderStatus())) throw ApiException.conflict("A delivery partner can be assigned only when the order is READY_FOR_PICKUP.");
        if (!orders.lockAvailablePartner(partnerId)) throw ApiException.conflict("Delivery partner is unavailable.");
        if (!orders.assignPartner(orderId, partnerId)) throw ApiException.conflict("Order already has an assignment or changed state.");
        return orders.adminOrder(orderId).orElseThrow();
    }

    @Transactional
    public Order advancePartnerStatus(long orderId, long partnerId, String next) {
        Order order = orders.partnerOrder(orderId, partnerId).orElseThrow(() -> ApiException.notFound("Assigned order not found."));
        String expected = switch (next) {
            case "DISPATCHED" -> "READY_FOR_PICKUP";
            case "DELIVERED" -> "DISPATCHED";
            default -> throw ApiException.badRequest("Partner may set DISPATCHED or DELIVERED only.");
        };
        if (!order.orderStatus().equals(expected)) throw ApiException.conflict("The requested delivery transition is not allowed.");
        if (!orders.updateStatus(orderId, expected, next)) throw ApiException.conflict("Order status changed; refresh and try again.");
        return orders.partnerOrder(orderId, partnerId).orElseThrow();
    }

    public PaymentResponse pay(long orderId, long customerId, String method, String demoOutcome) {
        if (!"TEST".equalsIgnoreCase(method)) throw ApiException.badRequest("paymentMethod must be TEST.");
        PaymentAttemptStarter.Started started = paymentStarter.start(orderId, customerId, "TEST");
        long paymentId = started.paymentId();
        boolean success;
        try { success = provider.verifiedSuccess(demoOutcome); }
        catch (RuntimeException ex) {
            payments.finish(paymentId, false, "MOCK-" + orderId + "-" + paymentId);
            throw ex;
        }
        String reference = "MOCK-" + orderId + "-" + paymentId;
        PaymentAttemptRepository.Result result = payments.finish(paymentId, success, reference);
        String status = result.status();
        String orderStatus = "SUCCESS".equals(status) ? "PLACED" : "PENDING_PAYMENT";
        return new PaymentResponse(orderId, orderStatus, paymentId, status, result.reference(),
                "SUCCESS".equals(status) ? "Payment verified. Your order is placed." : "Payment failed. You can retry this order.");
    }
}
