package com.quickbite.delivery;

import com.quickbite.order.OrderDtos.Order;
import com.quickbite.order.OrderService;
import com.quickbite.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/delivery/orders")
public class DeliveryOrderController {
    public record StatusBody(@NotBlank @Pattern(regexp = "DISPATCHED|DELIVERED") String status) {}
    private final OrderService orders;
    public DeliveryOrderController(OrderService orders) { this.orders = orders; }
    @GetMapping public List<Order> list(Authentication auth) { return orders.partnerOrders(CurrentUser.id(auth)); }
    @PatchMapping("/{id}/status") public Order status(@PathVariable long id, @Valid @RequestBody StatusBody body, Authentication auth) {
        return orders.advancePartnerStatus(id, CurrentUser.id(auth), body.status());
    }
}
