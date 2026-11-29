package com.quickbite.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "order_item")
public class OrderItemEntity {
    @EmbeddedId private OrderItemId id;
    @ManyToOne(fetch = FetchType.LAZY) @MapsId("orderId") @JoinColumn(name = "order_id") private FoodOrder order;
    @ManyToOne(fetch = FetchType.LAZY) @MapsId("foodItemId") @JoinColumn(name = "food_item_id") private FoodItem foodItem;
    @Column(nullable = false) private int quantity;
    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2) private BigDecimal unitPrice;
    protected OrderItemEntity() {}
}
