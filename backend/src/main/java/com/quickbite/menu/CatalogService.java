package com.quickbite.menu;

import com.quickbite.common.ApiException;
import com.quickbite.menu.MenuDtos.Category;
import com.quickbite.menu.MenuDtos.MenuItem;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class CatalogService {
    public record CategoryInput(String categoryName, String description) {}
    public record ItemInput(Long categoryId, String itemName, String description, BigDecimal price,
                            Integer stockQuantity, Boolean isAvailable) {}
    private final CatalogRepository catalog;
    public CatalogService(CatalogRepository catalog) { this.catalog = catalog; }

    public List<Category> publicCategories() { return catalog.categories(true); }
    public List<MenuItem> publicItems(String q, Long categoryId) { return catalog.items(q, categoryId, false); }
    public List<Category> adminCategories() { return catalog.categories(false); }
    public List<MenuItem> adminItems() { return catalog.items(null, null, true); }

    public Category createCategory(CategoryInput input) { return catalog.createCategory(input.categoryName().trim(), input.description()); }
    public Category updateCategory(long id, CategoryInput input) {
        return catalog.updateCategory(id, input.categoryName().trim(), input.description())
                .orElseThrow(() -> ApiException.notFound("Category not found."));
    }
    public void deactivateCategory(long id) {
        if (!catalog.deactivateCategory(id)) throw ApiException.notFound("Category not found or already inactive.");
    }
    public MenuItem createItem(ItemInput input) { return catalog.createItem(input.categoryId(), input.itemName().trim(), input.description(), input.price(), input.stockQuantity(), input.isAvailable()); }
    public MenuItem updateItem(long id, ItemInput input) {
        return catalog.updateItem(id, input.categoryId(), input.itemName().trim(), input.description(), input.price(), input.stockQuantity(), input.isAvailable())
                .orElseThrow(() -> ApiException.notFound("Menu item not found."));
    }
    public void deactivateItem(long id) {
        if (!catalog.deactivateItem(id)) throw ApiException.notFound("Menu item not found or already inactive.");
    }
}
