package com.quickbite.order;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.quickbite.common.ApiException;
import com.quickbite.order.OrderDtos.CheckoutItem;
import com.quickbite.order.OrderDtos.CheckoutRequest;
import com.quickbite.order.OrderDtos.Order;
import com.quickbite.payment.MockPaymentProvider;
import com.quickbite.payment.PaymentAttemptRepository;
import com.quickbite.payment.PaymentAttemptStarter;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orders;
    @Mock PaymentAttemptRepository payments;
    @Mock MockPaymentProvider provider;
    @Mock PaymentAttemptStarter paymentStarter;
    private OrderService service;

    @BeforeEach void setUp() { service = new OrderService(orders, payments, provider, paymentStarter); }

    @Test void checkoutUsesServerPriceAndStoresOneMergedLine() {
        when(orders.itemForCheckout(8)).thenReturn(Optional.of(new OrderRepository.ItemSnapshot(8, "Burger", new BigDecimal("125.00"), 10, true, true)));
        when(orders.createPending(4, "Main Road", new BigDecimal("375.00"))).thenReturn(501L);
        when(orders.customerOrder(501, 4)).thenReturn(Optional.of(order(501, "PENDING_PAYMENT")));

        Order result = service.checkout(4, new CheckoutRequest(" Main Road ", List.of(new CheckoutItem(8, 1), new CheckoutItem(8, 2))));

        assertEquals(501L, result.orderId());
        verify(orders).addItem(501, 8, 3, new BigDecimal("125.00"));
    }

    @Test void checkoutRejectsUnavailableOrOutOfStockItemsBeforeCreatingOrder() {
        when(orders.itemForCheckout(8)).thenReturn(Optional.of(new OrderRepository.ItemSnapshot(8, "Burger", new BigDecimal("125.00"), 1, true, true)));
        assertThrows(ApiException.class, () -> service.checkout(4, new CheckoutRequest("Main Road", List.of(new CheckoutItem(8, 2)))));
        verify(orders, never()).createPending(anyLong(), anyString(), any(BigDecimal.class));
    }

    @Test void failedPaymentKeepsOrderPendingAndRetainsAttempt() {
        when(paymentStarter.start(501, 4, "TEST")).thenReturn(new PaymentAttemptStarter.Started(99, new BigDecimal("250.00")));
        when(provider.verifiedSuccess("FAILED")).thenReturn(false);
        when(payments.finish(99, false, "MOCK-501-99")).thenReturn(new PaymentAttemptRepository.Result("FAILED", "MOCK-501-99"));

        var response = service.pay(501, 4, "TEST", "FAILED");

        assertEquals("FAILED", response.paymentStatus());
        assertEquals("PENDING_PAYMENT", response.orderStatus());
        verify(payments).finish(99, false, "MOCK-501-99");
    }

    @Test void successfulPaymentPlacesTheOrderOnce() {
        when(paymentStarter.start(501, 4, "TEST")).thenReturn(new PaymentAttemptStarter.Started(99, new BigDecimal("250.00")));
        when(provider.verifiedSuccess("SUCCESS")).thenReturn(true);
        when(payments.finish(99, true, "MOCK-501-99")).thenReturn(new PaymentAttemptRepository.Result("SUCCESS", "MOCK-501-99"));

        var response = service.pay(501, 4, "TEST", "SUCCESS");

        assertEquals("SUCCESS", response.paymentStatus());
        assertEquals("PLACED", response.orderStatus());
        var sequence = inOrder(paymentStarter, provider, payments);
        sequence.verify(paymentStarter).start(501, 4, "TEST");
        sequence.verify(provider).verifiedSuccess("SUCCESS");
        sequence.verify(payments).finish(99, true, "MOCK-501-99");
    }

    @Test void customerCannotCancelAfterPreparationStarts() {
        when(orders.statusForCustomer(501, 4)).thenReturn(Optional.of("PREPARING"));
        assertThrows(ApiException.class, () -> service.cancel(501, 4));
        verify(orders, never()).updateStatus(anyLong(), anyString(), anyString());
    }

    @Test void adminCannotSkipOrderStates() {
        when(orders.adminOrder(501)).thenReturn(Optional.of(order(501, "PLACED")));
        assertThrows(ApiException.class, () -> service.advanceAdminStatus(501, "READY_FOR_PICKUP"));
        verify(orders, never()).updateStatus(anyLong(), anyString(), anyString());
    }

    @Test void partnerCannotAccessAnUnassignedOrder() {
        when(orders.partnerOrder(501, 11)).thenReturn(Optional.empty());
        assertThrows(ApiException.class, () -> service.advancePartnerStatus(501, 11, "DISPATCHED"));
        verify(orders, never()).updateStatus(anyLong(), anyString(), anyString());
    }

    @Test void customerCannotReadAnOrderTheyDoNotOwn() {
        when(orders.customerOrder(501, 4)).thenReturn(Optional.empty());
        assertThrows(ApiException.class, () -> service.customerOrder(501, 4));
    }

    private Order order(long id, String status) {
        return new Order(id, 4, null, "Main Road", OffsetDateTime.now(), status, "INR",
                new BigDecimal("250.00"), List.of(), List.of(), null);
    }
}
