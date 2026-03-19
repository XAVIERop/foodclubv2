-- =====================================================
-- MINI MEALS - Complete Menu Replacement
-- =====================================================
-- This script DELETES all existing menu items for Mini Meals
-- and inserts the complete new menu (~225 items)
-- Categories: South Indian, Chinese, Rolls, Beverages
-- =====================================================

DO $$
DECLARE
    v_cafe_id UUID;
    v_count INTEGER;
    rec RECORD;
BEGIN
    -- Get Mini Meals cafe ID
    SELECT id INTO v_cafe_id FROM public.cafes WHERE LOWER(name) = 'mini meals';
    
    IF v_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Cafe "Mini Meals" not found!';
    END IF;
    
    RAISE NOTICE 'Found Mini Meals cafe: %', v_cafe_id;
    
    -- Count existing items
    SELECT COUNT(*) INTO v_count FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE 'Existing menu items to delete: %', v_count;
    
    -- DELETE all existing menu items
    DELETE FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE '✅ Deleted % existing menu items', v_count;

    -- =====================================================
    -- SOUTH INDIAN - Plain Dosa
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Dosa', 80, 'Plain Dosa', true, true),
    (v_cafe_id, 'Plain Butter Dosa', 100, 'Plain Dosa', true, true),
    (v_cafe_id, 'Plain Onion Dosa', 90, 'Plain Dosa', true, true),
    (v_cafe_id, 'Plain Cheese Dosa', 110, 'Plain Dosa', true, true);

    -- =====================================================
    -- SOUTH INDIAN - Masala Dosa
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Masala Dosa', 100, 'Masala Dosa', true, true),
    (v_cafe_id, 'Butter Masala Dosa', 110, 'Masala Dosa', true, true),
    (v_cafe_id, 'Onion Masala Dosa', 120, 'Masala Dosa', true, true),
    (v_cafe_id, 'Cheese Masala Dosa', 130, 'Masala Dosa', true, true),
    (v_cafe_id, 'Paneer Masala Dosa', 130, 'Masala Dosa', true, true),
    (v_cafe_id, 'Mysore Masala Dosa', 120, 'Masala Dosa', true, true),
    (v_cafe_id, 'Cheese Paneer Masala Dosa', 150, 'Masala Dosa', true, true);

    -- =====================================================
    -- SOUTH INDIAN - Fusion Dosa
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Paneer Tikka Dosa', 180, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Mix Veg Dosa', 160, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Chilli Paneer Dosa', 190, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Jini Dosa', 170, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Schezwan Dosa', 140, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Mysore Dosa', 90, 'Fusion Dosa', true, true),
    (v_cafe_id, 'Spring Dosa', 140, 'Fusion Dosa', true, true);

    -- =====================================================
    -- SOUTH INDIAN - Uthappam
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Classic Uthappam', 100, 'Uthappam', true, true),
    (v_cafe_id, 'Onion Uthappam', 110, 'Uthappam', true, true),
    (v_cafe_id, 'Mix Veg Uthappam', 130, 'Uthappam', true, true),
    (v_cafe_id, 'Tomato Uthappam', 110, 'Uthappam', true, true);

    -- =====================================================
    -- SOUTH INDIAN - Idli & Vada
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Idli', 50, 'Idli & Vada', true, true),
    (v_cafe_id, 'Masala Idli', 90, 'Idli & Vada', true, true),
    (v_cafe_id, 'Thatte Idli', 100, 'Idli & Vada', true, true),
    (v_cafe_id, 'Medu Vada', 60, 'Idli & Vada', true, true),
    (v_cafe_id, 'Medu Vada (Plate)', 90, 'Idli & Vada', true, true);

    -- =====================================================
    -- CHINESE - Momos
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Momos', 100, 'Momos', true, true),
    (v_cafe_id, 'Paneer Momos', 130, 'Momos', true, true),
    (v_cafe_id, 'Veg Fried Momos', 130, 'Momos', true, true),
    (v_cafe_id, 'Paneer Fried Momos', 150, 'Momos', true, true),
    (v_cafe_id, 'Veg KFC Momos', 150, 'Momos', true, true),
    (v_cafe_id, 'Paneer KFC Momos', 160, 'Momos', true, true),
    (v_cafe_id, 'Veg Peri Peri Momos', 130, 'Momos', true, true),
    (v_cafe_id, 'Paneer Peri Peri Momos', 150, 'Momos', true, true),
    (v_cafe_id, 'Veg Chilli Momos', 150, 'Momos', true, true),
    (v_cafe_id, 'Paneer Chilli Momos', 170, 'Momos', true, true),
    (v_cafe_id, 'Veg Makhani Momos', 160, 'Momos', true, true),
    (v_cafe_id, 'Paneer Makhani Momos', 180, 'Momos', true, true),
    (v_cafe_id, 'Veg Afghani Momos', 170, 'Momos', true, true),
    (v_cafe_id, 'Paneer Afghani Momos', 180, 'Momos', true, true);

    -- =====================================================
    -- CHINESE - Noodles & Fried Rice
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Chowmein', 130, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Veg Hakka Noodles', 150, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Chilli Garlic Noodles', 150, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Schezwan Noodles', 180, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Veg Fried Rice', 140, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Veg Chilli Garlic Rice', 150, 'Noodles & Fried Rice', true, true),
    (v_cafe_id, 'Schezwan Fried Rice', 160, 'Noodles & Fried Rice', true, true);

    -- =====================================================
    -- CHINESE - Combos
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Manchurian + Veg Noodles', 170, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Hakka Noodles', 180, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Garlic Noodles', 180, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Schezwan Noodles', 180, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Veg Fried Rice', 170, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Chilli Garlic Rice', 180, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian + Schezwan Fried Rice', 180, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Veg Noodles', 180, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Garlic Noodles', 190, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Hakka Noodles', 190, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Schezwan Noodles', 190, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Veg Fried Rice', 180, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Garlic Rice', 190, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer + Schezwan Rice', 190, 'Combos', true, true);

    -- =====================================================
    -- CHINESE - Soup
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Manchow Soup', 110, 'Soup', true, true),
    (v_cafe_id, 'Sweet Corn Soup', 110, 'Soup', true, true),
    (v_cafe_id, 'Hot & Sour Soup', 110, 'Soup', true, true),
    (v_cafe_id, 'Lemon Coriander Soup', 100, 'Soup', true, true),
    (v_cafe_id, 'Mix Veg Soup', 110, 'Soup', true, true),
    (v_cafe_id, 'Talumein Soup', 110, 'Soup', true, true);

    -- =====================================================
    -- CHINESE - Gravys
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Hot Garlic Gravy', 160, 'Gravys', true, true),
    (v_cafe_id, 'Veg Manchurian Gravy', 160, 'Gravys', true, true),
    (v_cafe_id, 'Chilli Paneer Gravy', 170, 'Gravys', true, true),
    (v_cafe_id, 'Chilli Mushroom Gravy', 170, 'Gravys', true, true);

    -- =====================================================
    -- CHINESE - Starters
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'French Fries', 100, 'Starters', true, true),
    (v_cafe_id, 'Veg Spring Roll', 130, 'Starters', true, true),
    (v_cafe_id, 'Paneer Spring Roll', 130, 'Starters', true, true),
    (v_cafe_id, 'Chilli Potato', 150, 'Starters', true, true),
    (v_cafe_id, 'Honey Chilli Potato', 150, 'Starters', true, true),
    (v_cafe_id, 'Chilli Paneer', 160, 'Starters', true, true),
    (v_cafe_id, 'Chilli Mushroom', 130, 'Starters', true, true),
    (v_cafe_id, 'Chilli Baby Corn', 150, 'Starters', true, true),
    (v_cafe_id, 'Crispy Corn Salt & Pepper', 150, 'Starters', true, true),
    (v_cafe_id, 'Veg Manchurian', 170, 'Starters', true, true),
    (v_cafe_id, 'Veg Salted Pepper', 160, 'Starters', true, true);

    -- =====================================================
    -- CHINESE - Egg Rice & Noodles (Non-Veg)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Egg Noodles', 150, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Chilli Garlic Noodles', 160, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Schezwan Noodles', 160, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Hakka Noodles', 160, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Fried Rice', 150, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Chilli Garlic Fried Rice', 160, 'Egg Rice & Noodles', true, false),
    (v_cafe_id, 'Egg Schezwan Fried Rice', 160, 'Egg Rice & Noodles', true, false);

    -- =====================================================
    -- CHINESE - Pastas
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'White Sauce Pasta', 150, 'Pastas', true, true),
    (v_cafe_id, 'Red Sauce Pasta', 150, 'Pastas', true, true),
    (v_cafe_id, 'Pink Sauce Pasta', 170, 'Pastas', true, true),
    (v_cafe_id, 'Tandoori Pasta', 180, 'Pastas', true, true),
    (v_cafe_id, 'Spl. Topten Pasta (Any Sauce)', 160, 'Pastas', true, true),
    (v_cafe_id, 'Paneer Cheese Pasta', 190, 'Pastas', true, true);

    -- =====================================================
    -- ROLLS - Veg Rolls
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Roll', 85, 'Rolls', true, true),
    (v_cafe_id, 'Veg Noodle Roll', 100, 'Rolls', true, true),
    (v_cafe_id, 'Aloo Tikki Roll', 90, 'Rolls', true, true),
    (v_cafe_id, 'Mexican Tikki Roll', 100, 'Rolls', true, true),
    (v_cafe_id, 'Spicy Chole Roll', 95, 'Rolls', true, true),
    (v_cafe_id, 'Falafel Roll', 100, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Popcorn Roll', 125, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Roll', 130, 'Rolls', true, true),
    (v_cafe_id, 'Tandoori Paneer Roll', 130, 'Rolls', true, true),
    (v_cafe_id, 'Malai Paneer Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'BBQ Paneer Roll', 130, 'Rolls', true, true),
    (v_cafe_id, 'Schezwan Paneer Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Cheese Corn Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Bhurji Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Makhni Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Achari Chaap Roll', 135, 'Rolls', true, true),
    (v_cafe_id, 'Afghani Chaap Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Garlic Chaap Roll', 140, 'Rolls', true, true),
    (v_cafe_id, 'Malai Chaap Roll', 140, 'Rolls', true, true);

    -- =====================================================
    -- ROLLS - Egg Rolls (Non-Veg)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Egg Roll', 75, 'Rolls', true, false),
    (v_cafe_id, 'Egg Bhurji Roll', 85, 'Rolls', true, false),
    (v_cafe_id, 'Egg Roll', 95, 'Rolls', true, false),
    (v_cafe_id, 'Double Egg Roll', 105, 'Rolls', true, false),
    (v_cafe_id, 'Double Egg Paneer Roll', 155, 'Rolls', true, false),
    (v_cafe_id, 'Egg Cheese Roll', 145, 'Rolls', true, false),
    (v_cafe_id, 'Egg Noodle Roll', 110, 'Rolls', true, false),
    (v_cafe_id, 'Double Egg Noodle Roll', 120, 'Rolls', true, false);

    -- =====================================================
    -- ROLLS - Hara Bhara Kabab Rolls (Veg)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Hara Bhara Kabab Roll', 135, 'Rolls', true, true),
    (v_cafe_id, 'Hara Bhara Kabab Roll (Single)', 125, 'Rolls', true, true);

    -- =====================================================
    -- BEVERAGES - Cold Coffees (M/L sizes)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Cold Coffee (M)', 50, 'Cold Coffees', true, true),
    (v_cafe_id, 'Cold Coffee (L)', 80, 'Cold Coffees', true, true),
    (v_cafe_id, 'Oreo Cold Coffee (M)', 70, 'Cold Coffees', true, true),
    (v_cafe_id, 'Oreo Cold Coffee (L)', 100, 'Cold Coffees', true, true),
    (v_cafe_id, 'Brownie Cold Coffee (M)', 90, 'Cold Coffees', true, true),
    (v_cafe_id, 'Brownie Cold Coffee (L)', 120, 'Cold Coffees', true, true),
    (v_cafe_id, 'Frappe Coffee (M)', 80, 'Cold Coffees', true, true),
    (v_cafe_id, 'Frappe Coffee (L)', 110, 'Cold Coffees', true, true),
    (v_cafe_id, 'Oreo Frappe (M)', 90, 'Cold Coffees', true, true),
    (v_cafe_id, 'Oreo Frappe (L)', 120, 'Cold Coffees', true, true),
    (v_cafe_id, 'Strawberry Frappe (M)', 90, 'Cold Coffees', true, true),
    (v_cafe_id, 'Strawberry Frappe (L)', 120, 'Cold Coffees', true, true),
    (v_cafe_id, 'Black Cold Coffee (M)', 60, 'Cold Coffees', true, true),
    (v_cafe_id, 'Black Cold Coffee (L)', 90, 'Cold Coffees', true, true);

    -- =====================================================
    -- BEVERAGES - Shakes (M/L sizes)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Oreo Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Oreo Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Chocolate Oreo Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Chocolate Oreo Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Chocolate Brownie Shake (M)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Chocolate Brownie Shake (L)', 120, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Shake (M)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Shake (L)', 120, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Oreo Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Oreo Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Brownie Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Brownie Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Vanilla Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Vanilla Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Rose Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Rose Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Blue Berry Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Blue Berry Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Black Current Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Black Current Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Butterscotch Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Butterscotch Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Badam Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Badam Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Thandai Shake (M)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Thandai Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Mango Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Mango Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Pineapple Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Pineapple Shake (L)', 90, 'Shakes', true, true),
    (v_cafe_id, 'Banana Shake (M)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Banana Shake (L)', 90, 'Shakes', true, true);

    -- =====================================================
    -- BEVERAGES - Hot Beverages (single size)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Tea', 20, 'Hot Beverages', true, true),
    (v_cafe_id, 'Coffee', 25, 'Hot Beverages', true, true),
    (v_cafe_id, 'Hot Chocolate', 60, 'Hot Beverages', true, true),
    (v_cafe_id, 'Hot Milk', 40, 'Hot Beverages', true, true);

    -- =====================================================
    -- BEVERAGES - Fruit Juices (M/L sizes)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Pineapple Juice (M)', 50, 'Fruit Juices', true, true),
    (v_cafe_id, 'Pineapple Juice (L)', 80, 'Fruit Juices', true, true),
    (v_cafe_id, 'Watermelon Juice (M)', 50, 'Fruit Juices', true, true),
    (v_cafe_id, 'Watermelon Juice (L)', 80, 'Fruit Juices', true, true),
    (v_cafe_id, 'Carrot Juice (M)', 50, 'Fruit Juices', true, true),
    (v_cafe_id, 'Carrot Juice (L)', 80, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mosambi Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mosambi Juice (L)', 90, 'Fruit Juices', true, true),
    (v_cafe_id, 'Orange Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Orange Juice (L)', 90, 'Fruit Juices', true, true),
    (v_cafe_id, 'Pomegranate Juice (M)', 80, 'Fruit Juices', true, true),
    (v_cafe_id, 'Pomegranate Juice (L)', 110, 'Fruit Juices', true, true),
    (v_cafe_id, 'Strawberry Juice (M)', 70, 'Fruit Juices', true, true),
    (v_cafe_id, 'Strawberry Juice (L)', 100, 'Fruit Juices', true, true),
    (v_cafe_id, 'Apple Juice (M)', 80, 'Fruit Juices', true, true),
    (v_cafe_id, 'Apple Juice (L)', 110, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mix Fruit Juice (M)', 70, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mix Fruit Juice (L)', 100, 'Fruit Juices', true, true),
    (v_cafe_id, 'Papaya Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Papaya Juice (L)', 90, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mango Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Mango Juice (L)', 90, 'Fruit Juices', true, true),
    (v_cafe_id, 'Orange & Mosambi Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Orange & Mosambi Juice (L)', 90, 'Fruit Juices', true, true),
    (v_cafe_id, 'Pineapple & Mosambi Juice (M)', 60, 'Fruit Juices', true, true),
    (v_cafe_id, 'Pineapple & Mosambi Juice (L)', 90, 'Fruit Juices', true, true);

    -- =====================================================
    -- BEVERAGES - Mocktails (M/L sizes)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Mint Mojito (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Mint Mojito (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Green Apple (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Green Apple (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Blue Lagoon (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Blue Lagoon (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Watermelon Soda (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Watermelon Soda (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Aam Panna (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Aam Panna (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Kaala Khatta (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Kaala Khatta (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Bubblegum (M)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Bubblegum (L)', 90, 'Mocktails', true, true),
    (v_cafe_id, 'Nimbu Paani (M)', 30, 'Mocktails', true, true),
    (v_cafe_id, 'Nimbu Paani (L)', 60, 'Mocktails', true, true),
    (v_cafe_id, 'Nimbu Soda (M)', 50, 'Mocktails', true, true),
    (v_cafe_id, 'Nimbu Soda (L)', 80, 'Mocktails', true, true),
    (v_cafe_id, 'Ice Tea (M)', 40, 'Mocktails', true, true),
    (v_cafe_id, 'Ice Tea (L)', 70, 'Mocktails', true, true),
    (v_cafe_id, 'Ice Tea Soda (M)', 50, 'Mocktails', true, true),
    (v_cafe_id, 'Ice Tea Soda (L)', 80, 'Mocktails', true, true);

    -- =====================================================
    -- BEVERAGES - Lassi & Chaach (single size)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Kulhad Lassi', 50, 'Lassi & Chaach', true, true),
    (v_cafe_id, 'Masala Chaach', 40, 'Lassi & Chaach', true, true);

    -- Final count
    SELECT COUNT(*) INTO v_count FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE '✅ Total new menu items inserted: %', v_count;
    
    -- Show category breakdown
    RAISE NOTICE '--- Category Breakdown ---';
    FOR rec IN 
        SELECT category, COUNT(*) as cnt 
        FROM public.menu_items 
        WHERE cafe_id = v_cafe_id 
        GROUP BY category 
        ORDER BY category
    LOOP
        RAISE NOTICE '  %: % items', rec.category, rec.cnt;
    END LOOP;

END $$;

-- Verification query
SELECT category, COUNT(*) as item_count, 
       MIN(price) as min_price, MAX(price) as max_price
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) = 'mini meals')
GROUP BY category
ORDER BY category;

