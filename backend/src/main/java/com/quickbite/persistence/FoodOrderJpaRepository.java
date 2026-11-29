package com.quickbite.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodOrderJpaRepository extends JpaRepository<FoodOrder, Long> {}
