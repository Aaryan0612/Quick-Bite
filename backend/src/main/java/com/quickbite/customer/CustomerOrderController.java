package com.quickbite.customer;

import com.quickbite.order.OrderDtos.Order;
import com.quickbite.order.OrderDtos.PaymentResponse;
import com.quickbite.order.OrderService;
import com.quickbite.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/customer/orders")
public class CustomerOrderController {
    public record ItemBody(@NotNull @Positive Long foodItemId, @NotNull @Positive Integer quantity) {}
    public record CheckoutBody(@NotBlank @Size(max = 2000) String deliveryAddress,
                               @NotNull @Size(min = 1, max = 50) List<@Valid ItemBody> items) {}
    public record PaymentBody(@NotBlank String paymentMethod,
                              @Pattern(regexp = "SUCCESS|FAILED", flags = Pattern.Flag.CASE_INSENSITIVE) String demoOutcome) {}
    private final OrderService orders;
    public CustomerOrderController(OrderService orders) { this.orders = orders; }

    @PostMapping public Order checkout(@Valid @RequestBody CheckoutBody body, Authentication auth) {
        return orders.checkout(CurrentUser.id(auth), new com.quickbite.order.OrderDtos.CheckoutRequest(body.deliveryAddress(),
                body.items().stream().map(i -> new com.quickbite.order.OrderDtos.CheckoutItem(i.foodItemId(), i.quantity())).toList()));
    }
    @GetMapping public List<Order> list(Authentication auth) { return orders.customerOrders(CurrentUser.id(auth)); }
    @GetMapping("/{orderId}") public Order detail(@PathVariable long orderId, Authentication auth) {
        return orders.customerOrder(orderId, CurrentUser.id(auth));
    }
    @PostMapping("/{orderId}/cancel") public Order cancel(@PathVariable long orderId, Authentication auth) {
        return orders.cancel(orderId, CurrentUser.id(auth));
    }
    @PostMapping("/{orderId}/payment-attempts") public PaymentResponse pay(@PathVariable long orderId,
            @Valid @RequestBody PaymentBody body, Authentication auth) {
        return orders.pay(orderId, CurrentUser.id(auth), body.paymentMethod(), body.demoOutcome());
    }
}
