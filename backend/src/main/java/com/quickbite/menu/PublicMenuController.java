package com.quickbite.menu;

import com.quickbite.menu.MenuDtos.Category;
import com.quickbite.menu.MenuDtos.MenuItem;
import com.quickbite.menu.MenuDtos.Restaurant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
public class PublicMenuController {
    private final CatalogService catalog;
    private final Restaurant restaurant;
    public PublicMenuController(CatalogService catalog,
                                @Value("${app.restaurant.name}") String name,
                                @Value("${app.restaurant.contact}") String contact) {
        this.catalog = catalog;
        this.restaurant = new Restaurant(name, contact);
    }
    @GetMapping("/restaurant") public Restaurant restaurant() { return restaurant; }
    @GetMapping("/categories") public List<Category> categories() { return catalog.publicCategories(); }
    @GetMapping("/menu-items") public List<MenuItem> items(@RequestParam(required = false) String q,
                                                            @RequestParam(required = false) Long categoryId) {
        return catalog.publicItems(q, categoryId);
    }
}
