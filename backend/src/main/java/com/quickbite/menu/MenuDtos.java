package com.quickbite.menu;

import java.math.BigDecimal;

public final class MenuDtos {
    private MenuDtos() {}

    public record Category(long id, String name, String description, boolean active) {}

    public record MenuItem(long id, long categoryId, String categoryName, String itemName,
                           String description, BigDecimal price, int stockQuantity,
                           boolean available, boolean active) {}

    public record Restaurant(String name, String contact) {}
}
