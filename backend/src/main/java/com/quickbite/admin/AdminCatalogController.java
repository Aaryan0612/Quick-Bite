package com.quickbite.admin;

import com.quickbite.menu.CatalogService;
import com.quickbite.menu.MenuDtos.Category;
import com.quickbite.menu.MenuDtos.MenuItem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminCatalogController {
    public record CategoryBody(@NotBlank @Size(max = 100) String categoryName, @Size(max = 500) String description) {}
    public record ItemBody(@NotNull Long categoryId, @NotBlank @Size(max = 140) String itemName,
                           @Size(max = 1000) String description, @NotNull @DecimalMin("0.00") BigDecimal price,
                           @NotNull @PositiveOrZero Integer stockQuantity, @NotNull Boolean isAvailable) {}
    private final CatalogService catalog;
    public AdminCatalogController(CatalogService catalog) { this.catalog = catalog; }

    @GetMapping("/categories") public List<Category> categories() { return catalog.adminCategories(); }
    @PostMapping("/categories") public Category createCategory(@Valid @RequestBody CategoryBody body) {
        return catalog.createCategory(new CatalogService.CategoryInput(body.categoryName(), body.description()));
    }
    @PutMapping("/categories/{id}") public Category updateCategory(@PathVariable long id, @Valid @RequestBody CategoryBody body) {
        return catalog.updateCategory(id, new CatalogService.CategoryInput(body.categoryName(), body.description()));
    }
    @PatchMapping("/categories/{id}/deactivate") public void deactivateCategory(@PathVariable long id) { catalog.deactivateCategory(id); }
    @GetMapping("/menu-items") public List<MenuItem> items() { return catalog.adminItems(); }
    @PostMapping("/menu-items") public MenuItem createItem(@Valid @RequestBody ItemBody body) {
        return catalog.createItem(input(body));
    }
    @PutMapping("/menu-items/{id}") public MenuItem updateItem(@PathVariable long id, @Valid @RequestBody ItemBody body) {
        return catalog.updateItem(id, input(body));
    }
    @PatchMapping("/menu-items/{id}/deactivate") public void deactivateItem(@PathVariable long id) { catalog.deactivateItem(id); }
    private CatalogService.ItemInput input(ItemBody body) {
        return new CatalogService.ItemInput(body.categoryId(), body.itemName(), body.description(), body.price(), body.stockQuantity(), body.isAvailable());
    }
}
