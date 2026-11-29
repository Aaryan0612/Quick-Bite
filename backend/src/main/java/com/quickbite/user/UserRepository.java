package com.quickbite.user;

import java.util.List;
import java.util.Optional;
import com.quickbite.persistence.AppUser;
import com.quickbite.persistence.AppUserJpaRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {
    private final JdbcTemplate jdbc;
    private final AppUserJpaRepository jpa;
    public UserRepository(JdbcTemplate jdbc, AppUserJpaRepository jpa) { this.jdbc = jdbc; this.jpa = jpa; }

    public record Account(long id, String fullName, String email, String phone, String passwordHash, String role, boolean active) {
        public UserDto dto() { return new UserDto(id, fullName, email, role); }
    }

    private static final org.springframework.jdbc.core.RowMapper<Account> MAPPER = (rs, row) -> new Account(
            rs.getLong("user_id"), rs.getString("full_name"), rs.getString("email"),
            rs.getString("phone"), rs.getString("password_hash"), rs.getString("role"), rs.getBoolean("active"));

    public Optional<Account> findByEmail(String email) {
        return jpa.findByEmailIgnoreCase(email).map(UserRepository::account);
    }

    public Optional<Account> findById(long id) {
        return jpa.findById(id).filter(AppUser::isActive).map(UserRepository::account);
    }

    private static Account account(AppUser user) {
        return new Account(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.getPasswordHash(), user.getRole().name(), user.isActive());
    }

    public Account create(String name, String email, String phone, String hash, String role) {
        return jdbc.queryForObject("""
                INSERT INTO app_user(full_name, email, phone, password_hash, role)
                VALUES (?, ?, ?, ?, ?) RETURNING *
                """, MAPPER, name, email, phone, hash, role);
    }

    public List<UserDto> deliveryPartners(boolean availableOnly) {
        String availability = availableOnly ? "AND NOT EXISTS (SELECT 1 FROM food_order o WHERE o.delivery_partner_id = u.user_id " +
                "AND o.order_status IN ('READY_FOR_PICKUP', 'DISPATCHED')) " : "";
        return jdbc.query("SELECT user_id, full_name, email, role FROM app_user u WHERE role = 'DELIVERY_PARTNER' AND active = TRUE " +
                        availability + "ORDER BY full_name",
                (rs, row) -> new UserDto(rs.getLong("user_id"), rs.getString("full_name"), rs.getString("email"), rs.getString("role")));
    }
}
