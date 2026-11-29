package com.quickbite.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DemoUserBootstrap implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DemoUserBootstrap(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        provision("DEMO_ADMIN", "RESTAURANT_ADMIN");
        provision("DEMO_PARTNER", "DELIVERY_PARTNER");
    }

    private void provision(String prefix, String role) {
        String name = env(prefix + "_NAME");
        String email = env(prefix + "_EMAIL");
        String phone = env(prefix + "_PHONE");
        String password = env(prefix + "_PASSWORD");
        if (name == null && email == null && phone == null && password == null) return;
        if (name == null || email == null || phone == null || password == null || password.length() < 12) {
            throw new IllegalStateException(prefix + " requires NAME, EMAIL, PHONE and PASSWORD (12+ characters)");
        }
        String normalizedEmail = email.trim().toLowerCase();
        Integer existing = jdbc.queryForObject(
                "SELECT COUNT(*) FROM app_user WHERE email = ?", Integer.class, normalizedEmail);
        if (existing != null && existing > 0) return;
        jdbc.update("""
                INSERT INTO app_user(full_name, email, phone, password_hash, role)
                VALUES (?, ?, ?, ?, ?)
                """, name.trim(), normalizedEmail, phone.trim(), passwordEncoder.encode(password), role);
    }

    private String env(String key) {
        String value = System.getenv(key);
        return value == null || value.isBlank() ? null : value;
    }
}
