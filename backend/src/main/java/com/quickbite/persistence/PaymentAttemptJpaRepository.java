package com.quickbite.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentAttemptJpaRepository extends JpaRepository<PaymentAttemptEntity, Long> {}
