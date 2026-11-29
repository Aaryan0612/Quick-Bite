package com.quickbite.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodItemJpaRepository extends JpaRepository<FoodItem, Long> {}
