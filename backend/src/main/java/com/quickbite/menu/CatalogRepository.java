package com.quickbite.menu;

import com.quickbite.menu.MenuDtos.Category;
import com.quickbite.menu.MenuDtos.MenuItem;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CatalogRepository {
    private final JdbcTemplate jdbc;
    public CatalogRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<Category> categories(boolean includeInactive) {
        return jdbc.query("SELECT category_id, category_name, description, active FROM food_category " +
                        (includeInactive ? "" : "WHERE active = TRUE ") + "ORDER BY category_name",
                (rs, row) -> new Category(rs.getLong("category_id"), rs.getString("category_name"), rs.getString("description"), rs.getBoolean("active")));
    }

    public List<MenuItem> items(String query, Long categoryId, boolean activeOnly) {
        String sql = """
                SELECT i.food_item_id, i.category_id, c.category_name, i.item_name,
                       i.description, i.price, i.stock_quantity, i.is_available, i.active
                FROM food_item i JOIN food_category c ON c.category_id = i.category_id
                WHERE (? = TRUE OR (i.active = TRUE AND i.is_available = TRUE AND c.active = TRUE))
                  AND (? = TRUE OR LOWER(i.item_name) LIKE LOWER(CONCAT('%', ?, '%')))
                  AND (? = TRUE OR i.category_id = ?)
                ORDER BY c.category_name, i.item_name
                """;
        return jdbc.query(sql, (rs, row) -> new MenuItem(rs.getLong("food_item_id"), rs.getLong("category_id"),
                        rs.getString("category_name"), rs.getString("item_name"), rs.getString("description"),
                        rs.getBigDecimal("price"), rs.getInt("stock_quantity"), rs.getBoolean("is_available"), rs.getBoolean("active")),
                activeOnly, query == null || query.isBlank(), query == null ? "" : query,
                categoryId == null, categoryId == null ? 0L : categoryId);
    }

    public Category createCategory(String name, String description) {
        return jdbc.queryForObject("INSERT INTO food_category(category_name, description) VALUES (?, ?) RETURNING category_id, category_name, description, active",
                (rs, row) -> new Category(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getBoolean(4)), name, description);
    }

    public Optional<Category> updateCategory(long id, String name, String description) {
        return jdbc.query("UPDATE food_category SET category_name = ?, description = ?, updated_at = CURRENT_TIMESTAMP " +
                        "WHERE category_id = ? RETURNING category_id, category_name, description, active",
                (rs, row) -> new Category(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getBoolean(4)), name, description, id).stream().findFirst();
    }

    public boolean deactivateCategory(long id) {
        return jdbc.update("UPDATE food_category SET active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE category_id = ? AND active = TRUE", id) > 0;
    }

    public MenuItem createItem(long categoryId, String name, String description, BigDecimal price, int stock, boolean available) {
        long id = jdbc.queryForObject("""
                INSERT INTO food_item(category_id, item_name, description, price, stock_quantity, is_available)
                VALUES (?, ?, ?, ?, ?, ?) RETURNING food_item_id
                """, Long.class, categoryId, name, description, price, stock, available);
        return itemById(id).orElseThrow();
    }

    public Optional<MenuItem> updateItem(long id, long categoryId, String name, String description,
                                          BigDecimal price, int stock, boolean available) {
        int changed = jdbc.update("""
                UPDATE food_item SET category_id = ?, item_name = ?, description = ?, price = ?,
                    stock_quantity = ?, is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE food_item_id = ?
                """, categoryId, name, description, price, stock, available, id);
        return changed == 0 ? Optional.empty() : itemById(id);
    }

    public boolean deactivateItem(long id) {
        return jdbc.update("UPDATE food_item SET active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE food_item_id = ? AND active = TRUE", id) > 0;
    }

    private Optional<MenuItem> itemById(long id) {
        return jdbc.query("""
                SELECT i.food_item_id, i.category_id, c.category_name, i.item_name, i.description,
                       i.price, i.stock_quantity, i.is_available, i.active FROM food_item i
                JOIN food_category c ON c.category_id = i.category_id WHERE i.food_item_id = ?
                """, (rs, row) -> new MenuItem(rs.getLong(1), rs.getLong(2), rs.getString(3), rs.getString(4),
                rs.getString(5), rs.getBigDecimal(6), rs.getInt(7), rs.getBoolean(8), rs.getBoolean(9)), id).stream().findFirst();
    }
}
