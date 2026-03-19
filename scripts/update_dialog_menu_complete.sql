-- Update Dialog Cafe Menu - Complete Menu from Images
-- This script removes all existing Dialog menu items and adds the new comprehensive menu
-- Run this script directly in your Supabase SQL Editor

DO $$
DECLARE
    v_dialog_cafe_id UUID;
BEGIN
    -- Get Dialog cafe ID
    SELECT id INTO v_dialog_cafe_id 
    FROM public.cafes 
    WHERE name ILIKE '%dialog%' 
    LIMIT 1;
    
    IF v_dialog_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Dialog cafe not found in database';
    END IF;
    
    RAISE NOTICE 'Found Dialog cafe ID: %', v_dialog_cafe_id;
    
    -- Delete all existing menu items for Dialog
    DELETE FROM public.menu_items WHERE cafe_id = v_dialog_cafe_id;
    RAISE NOTICE 'Deleted all existing Dialog menu items';
    
    -- ========================================
    -- SUBS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Spicy Veg Sub', 'All Veggies, Without Any Patty', 90, 'Subs', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Aloo Tikki Sub', 'Potato Patty Filoling', 100, 'Subs', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Hanging Green Sub', 'Includes Veggie Patty', 110, 'Subs', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer Tikka Sub', 'Paneer Marinated in Spices & Grilled in a Tandoor', 130, 'Subs', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Tikka Sub', 'Marinated & Tandoor Grilled Chicken', 130, 'Subs', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Seekh Sub', 'Seekh Kebabs Filling Which Melts In the Mouth Chicken Mince mixed with onions & Spices', 130, 'Subs', false, true, NOW(), NOW());
    
    -- ========================================
    -- BURGERS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Aloo Tikki Burger', 'Aloo Tikki Burger', 70, 'Burgers', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Mc Veggie Burger', 'Mc Veggie Burger', 80, 'Burgers', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Super Freak Burger', 'Super Freak Burger', 90, 'Burgers', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Go Green Burger', 'Go Green Burger', 100, 'Burgers', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Crispy Chicken Burger', 'Crispy Chicken Burger', 100, 'Burgers', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Grilled Chicken Burger', 'Grilled Chicken Burger', 110, 'Burgers', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Crumby Chicken Burger', 'Crumby Chicken Burger', 110, 'Burgers', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Peri Peri Paneer Patty', 'Peri Peri Paneer Patty', 120, 'Burgers', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Korean Chicken Burger', 'Korean Chicken Burger', 130, 'Burgers', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Cheese Slices', 'Extra Cheese Slices', 30, 'Burgers', true, true, NOW(), NOW());
    
    -- ========================================
    -- WRAPS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Aloo Tikki Wrap', 'Aloo Tikki Wrap', 90, 'Wraps', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Veggie Patty Wrap', 'Veggie Patty Wrap', 100, 'Wraps', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer Tikka Wrap', 'Paneer Tikka Wrap', 120, 'Wraps', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Tikka Wrap', 'Chicken Tikka Wrap', 130, 'Wraps', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Seekh Wrap', 'Chicken Seekh Wrap', 130, 'Wraps', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Crispy Chicken Wrap', 'Crispy Chicken Wrap', 130, 'Wraps', false, true, NOW(), NOW());
    
    -- ========================================
    -- DESSERTS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Choco Lava Cake', 'Choco Lava Cake', 100, 'Desserts', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Choco Lava Cake With Vanilla Ice-Cream', 'Choco Lava Cake With Vanilla Ice-Cream', 130, 'Desserts', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Blue Berry Cheese Cake', 'Blue Berry Cheese Cake', 190, 'Desserts', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Biscoff Cheese Cake', 'Biscoff Cheese Cake', 210, 'Desserts', true, true, NOW(), NOW());
    
    -- ========================================
    -- MOJITO - VOHITO
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Virgin Mint Mojito', 'Virgin Mint Mojito', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Green Apple Mojito', 'Green Apple Mojito', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cranberry Mojito', 'Cranberry Mojito', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Black Magic', 'Black Magic', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Bubble Gum Mojito', 'Bubble Gum Mojito', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Blue Curaso Mojito', 'Blue Curaso Mojito', 110, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Kiwi Mojito', 'Kiwi Mojito', 130, 'Mojito - Vohito', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Water Melon Mojito', 'Water Melon Mojito', 130, 'Mojito - Vohito', true, true, NOW(), NOW());
    
    -- ========================================
    -- ICED TEAS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Lemon - Mint Iced Tea', 'Beloved Refreshing Drink Always', 120, 'Iced Teas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Sparkling Peach Iced Tea', 'Peach Infused Tea Served On The Rocks Along With Crushed Peach Fruit', 120, 'Iced Teas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Water Melon Iced Tea', 'Water Melon Iced Tea', 140, 'Iced Teas', true, true, NOW(), NOW());
    
    -- ========================================
    -- SIDES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'French Fries', 'French Fries', 130, 'Sides', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Nuggets', 'Chicken Nuggets', 140, 'Sides', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Peri-Peri Fries', 'Peri-Peri Fries', 140, 'Sides', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Masala Fries', 'Masala Fries', 150, 'Sides', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Zesty C4 Fries', 'Zesty C4 Fries', 160, 'Sides', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Clucnk N Crunch', 'A Combo of Chicken Wings, Chicken Popcorn & Masala Fries', 230, 'Sides', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Dialog''s Chicken Bucket', 'Dialog''s Chicken Bucket', 530, 'Sides', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Add On: Peri-Peri Masala / Extra Thousand Dip', 'Peri-Peri Masala / Extra Thousand Dip', 10, 'Sides', true, true, NOW(), NOW());
    
    -- ========================================
    -- PASTAS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Penne Alfredo', 'Penne Tossed with White Sauce & Garden Vegetables', 180, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Penne Arrabiata', 'Penne Tossed with Spicy Red Tomato Sauce & Garden Vegetables', 180, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Zesty Pasta', 'Zesty Pasta', 200, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pink Sauce Pasta', 'Pink Sauce Pasta', 200, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Mushroom Sauce Pasta', 'Mushroom Sauce Pasta', 200, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Makhni Sauce Pasta', 'Makhni Sauce Pasta', 200, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pink Mushroom Sauce Pasta', 'Pink Mushroom Sauce Pasta', 220, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Oven Baked Pasta', 'Alfredo / Arrabiata / Makhni / Pink', 220, 'Pastas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Add On: Chicken', 'Add On: Chicken', 70, 'Pastas', false, true, NOW(), NOW());
    
    -- ========================================
    -- CRISPY TOASTIES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Cheese Garlic Bread', 'Cheese Garlic Bread', 100, 'Crispy Toasties', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cheese Garlic Bread Sticks', 'Cheese Garlic Bread Sticks', 160, 'Crispy Toasties', true, true, NOW(), NOW());
    
    -- ========================================
    -- HAND TOASTED VEG PIZZAS (Small, Medium, Large sizes as separate items)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    -- Margherita
    (v_dialog_cafe_id, 'Margherita (S 8")', 'An Old Country Original: Classic Cheese - Small 8 inch', 130, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Margherita (M 11")', 'An Old Country Original: Classic Cheese - Medium 11 inch', 300, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Margherita (L 16")', 'An Old Country Original: Classic Cheese - Large 16 inch', 510, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- C4 Margherita
    (v_dialog_cafe_id, 'C4 Margherita (S 8")', 'Extra Cheese on Cheese: Double Cheese - Small 8 inch', 180, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'C4 Margherita (M 11")', 'Extra Cheese on Cheese: Double Cheese - Medium 11 inch', 370, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'C4 Margherita (L 16")', 'Extra Cheese on Cheese: Double Cheese - Large 16 inch', 570, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- 3 Dimensions
    (v_dialog_cafe_id, '3 Dimensions (S 8")', 'OTC Onion, Tomato, Capsicum / OTS Onion, Tomato, Sweet Corn / OTM Onion, Tomato, Mushroom - Small 8 inch', 200, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, '3 Dimensions (M 11")', 'OTC Onion, Tomato, Capsicum / OTS Onion, Tomato, Sweet Corn / OTM Onion, Tomato, Mushroom - Medium 11 inch', 360, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, '3 Dimensions (L 16")', 'OTC Onion, Tomato, Capsicum / OTS Onion, Tomato, Sweet Corn / OTM Onion, Tomato, Mushroom - Large 16 inch', 590, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- High-Five
    (v_dialog_cafe_id, 'High-Five (S 8")', 'Onion, Capsicum, Mushroom, Tomato, Red Paprika - Small 8 inch', 210, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'High-Five (M 11")', 'Onion, Capsicum, Mushroom, Tomato, Red Paprika - Medium 11 inch', 380, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'High-Five (L 16")', 'Onion, Capsicum, Mushroom, Tomato, Red Paprika - Large 16 inch', 610, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Paneer King
    (v_dialog_cafe_id, 'Paneer King (S 8")', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Small 8 inch', 230, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer King (M 11")', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Medium 11 inch', 430, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer King (L 16")', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Large 16 inch', 650, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Exotica
    (v_dialog_cafe_id, 'Exotica (S 8")', 'Red Paprika, Baby Corn, Green Capsicum, Black & Green Olives, Jalapeno - Small 8 inch', 230, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Exotica (M 11")', 'Red Paprika, Baby Corn, Green Capsicum, Black & Green Olives, Jalapeno - Medium 11 inch', 390, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Exotica (L 16")', 'Red Paprika, Baby Corn, Green Capsicum, Black & Green Olives, Jalapeno - Large 16 inch', 630, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Spicy Paneer
    (v_dialog_cafe_id, 'Spicy Paneer (S 8")', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato & Red Paprika - Small 8 inch', 240, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Spicy Paneer (M 11")', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato & Red Paprika - Medium 11 inch', 440, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Spicy Paneer (L 16")', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato & Red Paprika - Large 16 inch', 660, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Paneer Makhni
    (v_dialog_cafe_id, 'Paneer Makhni (S 8")', 'Makhni Sauce, Makhni Paneer, Onion, Capsicum, Tomato, Red Paprika - Small 8 inch', 240, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer Makhni (M 11")', 'Makhni Sauce, Makhni Paneer, Onion, Capsicum, Tomato, Red Paprika - Medium 11 inch', 440, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Paneer Makhni (L 16")', 'Makhni Sauce, Makhni Paneer, Onion, Capsicum, Tomato, Red Paprika - Large 16 inch', 660, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Pindi Paneer
    (v_dialog_cafe_id, 'Pindi Paneer (S 8")', 'Tandoori Spicy Paneer, Onion, Tomato, Red Paprika, Sweet Corn, Jalapeno - Small 8 inch', 240, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pindi Paneer (M 11")', 'Tandoori Spicy Paneer, Onion, Tomato, Red Paprika, Sweet Corn, Jalapeno - Medium 11 inch', 460, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pindi Paneer (L 16")', 'Tandoori Spicy Paneer, Onion, Tomato, Red Paprika, Sweet Corn, Jalapeno - Large 16 inch', 700, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    -- Veggie Blast
    (v_dialog_cafe_id, 'Veggie Blast (S 8")', 'Red Capsicum, Yellow Capsicum, Black & Green Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Small 8 inch', 260, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Veggie Blast (M 11")', 'Red Capsicum, Yellow Capsicum, Black & Green Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Medium 11 inch', 440, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Veggie Blast (L 16")', 'Red Capsicum, Yellow Capsicum, Black & Green Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Large 16 inch', 640, 'Hand Toasted Veg Pizzas', true, true, NOW(), NOW());
    
    -- ========================================
    -- HAND TOASTED NON-VEG PIZZAS (Small, Medium, Large sizes as separate items)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    -- Chicken Tikka
    (v_dialog_cafe_id, 'Chicken Tikka (S 8")', 'Chicken Tikka, Onion, Red Paprika, Tandoori Sauce - Small 8 inch', 240, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Tikka (M 11")', 'Chicken Tikka, Onion, Red Paprika, Tandoori Sauce - Medium 11 inch', 460, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Tikka (L 16")', 'Chicken Tikka, Onion, Red Paprika, Tandoori Sauce - Large 16 inch', 680, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    -- Chicken Pepperoni
    (v_dialog_cafe_id, 'Chicken Pepperoni (S 8")', 'Chicken Pepperoni & Cheese, Red Paprika, Pizza Sauce - Small 8 inch', 250, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Pepperoni (M 11")', 'Chicken Pepperoni & Cheese, Red Paprika, Pizza Sauce - Medium 11 inch', 470, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Pepperoni (L 16")', 'Chicken Pepperoni & Cheese, Red Paprika, Pizza Sauce - Large 16 inch', 670, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    -- Pindi Chicken
    (v_dialog_cafe_id, 'Pindi Chicken (S 8")', 'Bar-B-Que Chicken, Onion, Red Paprika, Sweet Corn, Jalapeno, Black Olives - Small 8 inch', 250, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pindi Chicken (M 11")', 'Bar-B-Que Chicken, Onion, Red Paprika, Sweet Corn, Jalapeno, Black Olives - Medium 11 inch', 490, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Pindi Chicken (L 16")', 'Bar-B-Que Chicken, Onion, Red Paprika, Sweet Corn, Jalapeno, Black Olives - Large 16 inch', 690, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    -- Panama Chicken
    (v_dialog_cafe_id, 'Panama Chicken (S 8")', 'Chicken, Capsicum, Mushroom, Red Paprika, Green Olives - Small 8 inch', 260, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Panama Chicken (M 11")', 'Chicken, Capsicum, Mushroom, Red Paprika, Green Olives - Medium 11 inch', 480, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Panama Chicken (L 16")', 'Chicken, Capsicum, Mushroom, Red Paprika, Green Olives - Large 16 inch', 690, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    -- Chicken Burst
    (v_dialog_cafe_id, 'Chicken Burst (S 8")', 'Chicken Tikka, Meatball, Salami, Spicy Chicken, Red Paprika, Onion - Small 8 inch', 300, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Burst (M 11")', 'Chicken Tikka, Meatball, Salami, Spicy Chicken, Red Paprika, Onion - Medium 11 inch', 550, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chicken Burst (L 16")', 'Chicken Tikka, Meatball, Salami, Spicy Chicken, Red Paprika, Onion - Large 16 inch', 800, 'Hand Toasted Non-Veg Pizzas', false, true, NOW(), NOW());
    
    -- ========================================
    -- PIZZA UPGRADES & ADD-ONS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'C4 Cheesilicious Pizza (S)', 'Dialog''s Melted Cheese & Filler Cheese - Small 8 inch', 50, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'C4 Cheesilicious Pizza (M)', 'Dialog''s Melted Cheese & Filler Cheese - Medium 11 inch', 60, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'C4 Cheesilicious Pizza (L)', 'Dialog''s Melted Cheese & Filler Cheese - Large 16 inch', 70, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Zesty C4 Pizza (S)', 'Zesty C4 Pizza - Small 8 inch', 50, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Zesty C4 Pizza (M)', 'Zesty C4 Pizza - Medium 11 inch', 60, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Zesty C4 Pizza (L)', 'Zesty C4 Pizza - Large 16 inch', 70, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cheese Burst Pizza (S)', 'Process Cheese, Filler Cheese, Dialog''s Melted Cheese, Cheese Cubes - Small 8 inch', 80, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cheese Burst Pizza (M)', 'Process Cheese, Filler Cheese, Dialog''s Melted Cheese, Cheese Cubes - Medium 11 inch', 160, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cheese Burst Pizza (L)', 'Process Cheese, Filler Cheese, Dialog''s Melted Cheese, Cheese Cubes - Large 16 inch', 310, 'Pizza Upgrades', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Cheese (S)', 'Extra Cheese - Small 8 inch', 50, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Cheese (M)', 'Extra Cheese - Medium 11 inch', 90, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Cheese (L)', 'Extra Cheese - Large 16 inch', 110, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Topping (S)', 'Onion / Capsicum / Sweet Corn / Jalapenos / Red Paprika / Mushroom / Baby Corn / Black Olives - Small 8 inch', 40, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Topping (M)', 'Onion / Capsicum / Sweet Corn / Jalapenos / Red Paprika / Mushroom / Baby Corn / Black Olives - Medium 11 inch', 60, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Topping (L)', 'Onion / Capsicum / Sweet Corn / Jalapenos / Red Paprika / Mushroom / Baby Corn / Black Olives - Large 16 inch', 90, 'Pizza Add-ons', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Chicken (S)', 'Extra Chicken - Small 8 inch', 70, 'Pizza Add-ons', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Chicken (M)', 'Extra Chicken - Medium 11 inch', 130, 'Pizza Add-ons', false, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Extra Chicken (L)', 'Extra Chicken - Large 16 inch', 190, 'Pizza Add-ons', false, true, NOW(), NOW());
    
    -- ========================================
    -- COFFEES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Café Americano (Black Coffee)', 'Black Coffee', 100, 'Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Happiness (Is Cappuccino)', 'Prepared By Freshly Grounded Coffee Beans Imported From Malta', 140, 'Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Café Latte', 'Who Doesn''t Like A More Creamier Coffee With A Vanilla Shot In It!', 150, 'Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Café Mocha', 'Chocolaty Sibling Of Café Latte. Delicious', 150, 'Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Hazelnut Latte', 'Hazelnut Fusion With Freshly Grounded Coffee Beans', 150, 'Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Caramel Latte', 'Ye Coffee Hai Ya Toffee? Yum!', 150, 'Coffees', true, true, NOW(), NOW());
    
    -- ========================================
    -- HOT BEVERAGES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Hot Chocolate', 'Hershey''s Cocoa Syrup Mixed With Warm Steamed Milk, Sprinkled With Chocolate Powder', 140, 'Hot Beverages', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Nutella Hot Chocolate', 'Nutella Lover''s Delight If You''re Looking For Something Warm Without Caffeine', 160, 'Hot Beverages', true, true, NOW(), NOW());
    
    -- ========================================
    -- COLD COFFEES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Café Dialog Frappe', 'Classic Cold Coffee & Sprinkled With Choco Chips', 110, 'Cold Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Irish Iced Frappe', 'Irish Iced Frappe', 130, 'Cold Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Dialog''s Dare Devil Frappe', 'Dark Chocolat''s Deadly Combination With Dark Roasted Coffee', 140, 'Cold Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Crunchy Caramel Frappe', 'A Toffee Iced Frappe To Drool Over & Over', 140, 'Cold Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Hazelnut Frappe', 'Hazelnut Infusion Into Freshly Brewed Coffee Shots Dripped Over Ice & A Whipped Cream Topping', 140, 'Cold Coffees', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Double Choco Chip Frappe', 'Chocolaty Sibling Of Chocolate Heaven Pleasure', 140, 'Cold Coffees', true, true, NOW(), NOW());
    
    -- ========================================
    -- MILK SHAKES & SMOOTHIES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available, created_at, updated_at) VALUES
    (v_dialog_cafe_id, 'Frozen Strawberry Margarita Delight', 'A Customary Yummy Strawberry Milk Shake', 110, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Chocolate Heaven Pleasure', 'A True Chocolate Lover''s Ecstasy', 130, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Toasted Marsh Mallow', 'Dialog''s Secret Recipe Ingredient Mixed Into Blender & Hand Gun Toasted Mars Mallows', 130, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Cadbury- Gems Meets Kit-Kat', 'When Your Childhood Crush Gems Take Nuptial Vows With Wafer Kitkat In Our Blender', 130, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'No Cardio Only Oreo', 'Oreo Crushed With Chilled Milk & Chocolate Ice Cream', 130, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Strawberry Toasted Marsh Mallow', 'A Smooth Blend Of Crushed Fresh Strawberries Added To Toasted Marsh Mallow', 130, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Nutella Love Story', 'Instant Gratification Guaranteed. Highly Recommended', 150, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Choco Lava Shake', 'It''s Made With choco lava', 170, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Biscoff Shake', 'It''s Made With cookies and spread', 170, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Brownie Shake', 'It''s Made With Brownie', 170, 'Milk Shakes & Smoothies', true, true, NOW(), NOW()),
    (v_dialog_cafe_id, 'Ferrero Rocher Shake', 'Ferrero Rocher Shake', 180, 'Milk Shakes & Smoothies', true, true, NOW(), NOW());
    
    RAISE NOTICE '✅ Dialog cafe menu successfully updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = v_dialog_cafe_id);
    
END $$;

-- ========================================
-- VERIFICATION QUERIES (Run after the DO block)
-- ========================================

-- Summary by category
SELECT 
    category,
    COUNT(*) as item_count,
    SUM(CASE WHEN is_vegetarian THEN 1 ELSE 0 END) as veg_items,
    SUM(CASE WHEN NOT is_vegetarian THEN 1 ELSE 0 END) as non_veg_items
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE name ILIKE '%dialog%' LIMIT 1)
GROUP BY category
ORDER BY category;

-- Final summary
SELECT 
    COUNT(*) as total_items,
    COUNT(DISTINCT category) as total_categories,
    SUM(CASE WHEN is_vegetarian THEN 1 ELSE 0 END) as veg_items,
    SUM(CASE WHEN NOT is_vegetarian THEN 1 ELSE 0 END) as non_veg_items
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE name ILIKE '%dialog%' LIMIT 1);

