INSERT INTO food_category (category_name, description) VALUES
('Burgers', 'Freshly prepared burgers'),
('Sides', 'Snacks and sides'),
('Drinks', 'Cold beverages');

INSERT INTO food_item (category_id, item_name, description, price, stock_quantity, is_available)
SELECT food_category.category_id, seed.item_name, seed.description, seed.price, seed.stock_quantity, TRUE
FROM (VALUES
    ('Burgers', 'Classic Burger', 'Grilled patty with lettuce and house sauce', 150.00::numeric, 20),
    ('Burgers', 'Paneer Burger', 'Spiced paneer with crisp vegetables', 170.00::numeric, 16),
    ('Sides', 'Masala Fries', 'Crispy fries tossed with house masala', 80.00::numeric, 30),
    ('Drinks', 'Lime Soda', 'Fresh lime soda', 60.00::numeric, 25)
) AS seed(category_name, item_name, description, price, stock_quantity)
JOIN food_category USING (category_name);
