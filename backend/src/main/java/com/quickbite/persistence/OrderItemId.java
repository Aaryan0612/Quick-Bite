package com.quickbite.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class OrderItemId implements Serializable {
    @Column(name = "order_id") private Long orderId;
    @Column(name = "food_item_id") private Long foodItemId;
    protected OrderItemId() {}
    public OrderItemId(Long orderId, Long foodItemId) { this.orderId = orderId; this.foodItemId = foodItemId; }
    @Override public boolean equals(Object other) {
        if (this == other) return true;
        if (!(other instanceof OrderItemId that)) return false;
        return Objects.equals(orderId, that.orderId) && Objects.equals(foodItemId, that.foodItemId);
    }
    @Override public int hashCode() { return Objects.hash(orderId, foodItemId); }
}
