package com.quickbite.admin;

import com.quickbite.order.OrderDtos.Order;
import com.quickbite.order.OrderService;
import com.quickbite.user.UserDto;
import com.quickbite.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminOrderController {
    public record StatusBody(@NotBlank @Pattern(regexp = "CONFIRMED|PREPARING|READY_FOR_PICKUP") String status) {}
    public record AssignmentBody(@Positive long deliveryPartnerId) {}
    private final OrderService orders;
    private final UserRepository users;
    public AdminOrderController(OrderService orders, UserRepository users) { this.orders = orders; this.users = users; }
    @GetMapping("/orders") public List<Order> orders(@RequestParam(required = false) String status) { return orders.adminOrders(status); }
    @PatchMapping("/orders/{id}/status") public Order status(@PathVariable long id, @Valid @RequestBody StatusBody body) {
        return orders.advanceAdminStatus(id, body.status());
    }
    @GetMapping("/delivery-partners") public List<UserDto> deliveryPartners(@RequestParam(defaultValue = "true") boolean available) {
        return users.deliveryPartners(available);
    }
    @org.springframework.web.bind.annotation.PostMapping("/orders/{id}/assignment")
    public Order assign(@PathVariable long id, @Valid @RequestBody AssignmentBody body) {
        return orders.assignPartner(id, body.deliveryPartnerId());
    }
}
