package com.quickbite.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "food_category")
public class FoodCategory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "category_id") private Long id;
    @Column(name = "category_name", nullable = false, unique = true, length = 100) private String name;
    @Column(length = 500) private String description;
    @Column(nullable = false) private boolean active = true;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private OffsetDateTime updatedAt;
    protected FoodCategory() {}
}
