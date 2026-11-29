package com.quickbite.payment;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

@Repository
public class PaymentAttemptRepository {
    private final JdbcTemplate jdbc;
    public PaymentAttemptRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public long createInitiated(long orderId, BigDecimal amount, String method, String idempotencyKey) {
        return jdbc.queryForObject("""
                INSERT INTO payment_attempt(order_id, amount, payment_method, status, idempotency_key)
                VALUES (?, ?, ?, 'INITIATED', ?) RETURNING payment_id
                """, Long.class, orderId, amount, method, idempotencyKey);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Result finish(long paymentId, boolean success, String reference) {
        Optional<Result> existing = jdbc.query("SELECT status, transaction_reference FROM payment_attempt WHERE payment_id = ? FOR UPDATE",
                (rs, row) -> new Result(rs.getString(1), rs.getString(2)), paymentId).stream().findFirst();
        if (existing.isEmpty()) throw new IllegalStateException("Payment attempt disappeared");
        Result current = existing.get();
        if (!"INITIATED".equals(current.status())) return current;
        String finalStatus = success ? "SUCCESS" : "FAILED";
        jdbc.update("UPDATE payment_attempt SET status = ?, transaction_reference = ?, payment_date = CURRENT_TIMESTAMP WHERE payment_id = ? AND status = 'INITIATED'",
                finalStatus, reference, paymentId);
        if (success) {
            Long orderId = jdbc.queryForObject("SELECT order_id FROM payment_attempt WHERE payment_id = ?", Long.class, paymentId);
            jdbc.update("UPDATE food_order SET order_status = 'PLACED' WHERE order_id = ? AND order_status = 'PENDING_PAYMENT'", orderId);
        }
        return new Result(finalStatus, reference);
    }

    public boolean hasInitiated(long orderId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM payment_attempt WHERE order_id = ? AND status = 'INITIATED'", Integer.class, orderId) > 0;
    }
    public boolean hasSuccess(long orderId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM payment_attempt WHERE order_id = ? AND status = 'SUCCESS'", Integer.class, orderId) > 0;
    }
    public record Result(String status, String reference) {}
}
