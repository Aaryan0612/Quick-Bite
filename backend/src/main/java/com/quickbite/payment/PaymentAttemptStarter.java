package com.quickbite.payment;

import com.quickbite.common.ApiException;
import com.quickbite.order.OrderRepository;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentAttemptStarter {
    private final OrderRepository orders;
    private final PaymentAttemptRepository payments;
    public PaymentAttemptStarter(OrderRepository orders, PaymentAttemptRepository payments) {
        this.orders = orders; this.payments = payments;
    }

    @Transactional
    public Started start(long orderId, long customerId, String method) {
        BigDecimal amount = orders.customerPendingOrder(orderId, customerId)
                .orElseThrow(() -> ApiException.notFound("Pending order not found."));
        if (payments.hasSuccess(orderId)) throw ApiException.conflict("This order already has a successful payment.");
        if (payments.hasInitiated(orderId)) throw ApiException.conflict("A payment attempt is already in progress.");
        long paymentId = payments.createInitiated(orderId, amount, method, UUID.randomUUID().toString());
        return new Started(paymentId, amount);
    }

    public record Started(long paymentId, BigDecimal amount) {}
}
