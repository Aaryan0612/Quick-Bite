package com.quickbite.persistence;

import com.quickbite.order.OrderStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "food_order")
public class FoodOrder {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "order_id") private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "customer_id", nullable = false) private AppUser customer;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "delivery_partner_id") private AppUser deliveryPartner;
    @Column(name = "delivery_address", nullable = false, columnDefinition = "text") private String deliveryAddress;
    @Column(name = "order_date", nullable = false) private OffsetDateTime orderDate;
    @Enumerated(EnumType.STRING) @Column(name = "order_status", nullable = false, length = 32) private OrderStatus status;
    @Column(name = "total_amount", nullable = false, precision = 10, scale = 2) private BigDecimal totalAmount;
    protected FoodOrder() {}
}
