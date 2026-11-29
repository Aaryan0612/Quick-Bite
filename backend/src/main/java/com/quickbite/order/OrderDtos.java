package com.quickbite.order;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}
    public record CheckoutItem(long foodItemId, int quantity) {}
    public record CheckoutRequest(String deliveryAddress, List<CheckoutItem> items) {}
    public record OrderItem(long foodItemId, String itemName, int quantity, BigDecimal unitPrice, BigDecimal lineTotal) {}
    public record PaymentAttempt(long paymentAttemptId, String paymentMethod, String status,
                                 String transactionReference, OffsetDateTime paymentDate) {}
    public record Order(long orderId, long customerId, Long deliveryPartnerId, String deliveryAddress,
                        OffsetDateTime orderDate, String orderStatus, String currency, BigDecimal totalAmount,
                        List<OrderItem> items, List<PaymentAttempt> paymentAttempts, String message) {
        public Order withMessage(String value) {
            return new Order(orderId, customerId, deliveryPartnerId, deliveryAddress, orderDate, orderStatus,
                    currency, totalAmount, items, paymentAttempts, value);
        }
    }
    public record StatusRequest(String status) {}
    public record AssignmentRequest(long deliveryPartnerId) {}
    public record PaymentRequest(String paymentMethod, String demoOutcome) {}
    public record PaymentResponse(long orderId, String orderStatus, long paymentAttemptId,
                                  String paymentStatus, String transactionReference, String message) {}
}
