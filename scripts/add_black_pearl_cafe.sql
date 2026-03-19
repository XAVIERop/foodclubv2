-- =====================================================
-- ADD BLACK PEARL CAFE
-- =====================================================
-- This script adds Black Pearl Cafe as an off-campus cafe
-- and adds all menu items based on the provided menu
-- =====================================================

DO $$
DECLARE
    black_pearl_cafe_id UUID;
BEGIN
    -- Check if Black Pearl Cafe exists, if not create it
    SELECT id INTO black_pearl_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%black%pearl%' OR slug = 'blackpearlcafe';
    
    -- If cafe doesn't exist, create it
    IF black_pearl_cafe_id IS NULL THEN
        INSERT INTO public.cafes (
            id,
            name,
            slug,
            type,
            description,
            location,
            phone,
            hours,
            image_url,
            accepting_orders,
            priority,
            location_scope,
            is_active,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            'Black Pearl Cafe',
            'blackpearlcafe',
            'Cafe',
            'A delightful cafe offering a wide variety of hot and cold beverages, Korean & Japanese cuisine, maggi, paratha, sandwiches, burgers, momos, chaat, pizza, pasta, and much more!',
            'Manipal University Road, Jaipur, Rajasthan',
            '0000000000', -- Update with actual phone number
            '10:00 AM - 11:00 PM', -- Update with actual hours
            'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cafe-images/cafe-images/Screenshot%202026-01-17%20at%205.36.52%20PM.png',
            true,
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );
        
        -- Get the newly created cafe ID
        SELECT id INTO black_pearl_cafe_id FROM public.cafes WHERE slug = 'blackpearlcafe';
    ELSE
        -- Update existing cafe
        UPDATE public.cafes
        SET
            name = 'Black Pearl Cafe',
            slug = 'blackpearlcafe',
            type = 'Cafe',
            description = 'A delightful cafe offering a wide variety of hot and cold beverages, Korean & Japanese cuisine, maggi, paratha, sandwiches, burgers, momos, chaat, pizza, pasta, and much more!',
            location = 'Manipal University Road, Jaipur, Rajasthan',
            phone = '0000000000', -- Update with actual phone number
            hours = '10:00 AM - 11:00 PM', -- Update with actual hours
            image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cafe-images/cafe-images/Screenshot%202026-01-17%20at%205.36.52%20PM.png',
            accepting_orders = true,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = black_pearl_cafe_id;
    END IF;
    
    -- Clear existing menu items for Black Pearl Cafe
    DELETE FROM public.menu_items WHERE cafe_id = black_pearl_cafe_id;
    
    RAISE NOTICE 'Black Pearl Cafe ID: %', black_pearl_cafe_id;
    
    -- ========================================
    -- HOT BEVERAGES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Masala Chai', 'Traditional spiced tea', 25, 'Hot Beverages', true),
    (black_pearl_cafe_id, 'Hot Coffee', 'Hot coffee', 40, 'Hot Beverages', true);
    
    -- ========================================
    -- KOREAN & JAPANESE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Corn Dog', 'Korean style corn dog', 130, 'Korean & Japanese', true);
    
    -- ========================================
    -- COLD BEVERAGES & SHAKES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Mocha Cold Coffee (M)', 'Mocha cold coffee - Medium', 80, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Mocha Cold Coffee (L)', 'Mocha cold coffee - Large', 100, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Classic Cold Coffee (M)', 'Classic cold coffee - Medium', 60, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Classic Cold Coffee (L)', 'Classic cold coffee - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Banana Shake (M)', 'Banana shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Banana Shake (L)', 'Banana shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Pineapple Shake (M)', 'Pineapple shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Pineapple Shake (L)', 'Pineapple shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Vanilla Shake (M)', 'Vanilla shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Vanilla Shake (L)', 'Vanilla shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Mango Shake (M)', 'Mango shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Mango Shake (L)', 'Mango shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Cranberry Shake (M)', 'Cranberry shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Cranberry Shake (L)', 'Cranberry shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Strawberry Shake (M)', 'Strawberry shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Strawberry Shake (L)', 'Strawberry shake - Large', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Cold Coffee with Ice Cream (M)', 'Cold coffee with ice cream - Medium', 80, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Cold Coffee with Ice Cream (L)', 'Cold coffee with ice cream - Large', 100, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Paan Shake (M)', 'Paan shake - Medium', 70, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Paan Shake (L)', 'Paan shake - Large', 100, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Oreo Shake (M)', 'Oreo shake - Medium', 80, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Oreo Shake (L)', 'Oreo shake - Large', 110, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Chocolate Shake (M)', 'Chocolate shake - Medium', 80, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Chocolate Shake (L)', 'Chocolate shake - Large', 110, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Kit Kat Shake (M)', 'Kit Kat shake - Medium', 90, 'Cold Beverages & Shakes', true),
    (black_pearl_cafe_id, 'Kit Kat Shake (L)', 'Kit Kat shake - Large', 120, 'Cold Beverages & Shakes', true);
    
    -- ========================================
    -- MOCKTAILS & COOLERS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Fresh Lime Soda (M)', 'Fresh lime soda - Medium', 50, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Fresh Lime Soda (L)', 'Fresh lime soda - Large', 70, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Kala Khatta', 'Kala khatta mocktail', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Kala Khatta (L)', 'Kala khatta mocktail - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Mint Mojito', 'Mint mojito', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Mint Mojito (L)', 'Mint mojito - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Litchi Punch', 'Litchi punch', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Litchi Punch (L)', 'Litchi punch - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Peach Iced Tea', 'Peach iced tea', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Peach Iced Tea (L)', 'Peach iced tea - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Chilli Guava', 'Chilli guava mocktail', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Chilli Guava (L)', 'Chilli guava mocktail - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Water Cooler Iced Tea', 'Water cooler iced tea', 60, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Water Cooler Iced Tea (L)', 'Water cooler iced tea - Large', 90, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Pink Lady', 'Pink lady mocktail', 70, 'Mocktails & Coolers', true),
    (black_pearl_cafe_id, 'Pink Lady (L)', 'Pink lady mocktail - Large', 100, 'Mocktails & Coolers', true);
    
    -- ========================================
    -- MAGGI
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Plain Maggi', 'Plain maggi', 40, 'Maggi', true),
    (black_pearl_cafe_id, 'Masala Maggi', 'Masala maggi', 50, 'Maggi', true),
    (black_pearl_cafe_id, 'Punjabi Tadka Maggi', 'Punjabi tadka maggi', 60, 'Maggi', true),
    (black_pearl_cafe_id, 'Paneer Maggi', 'Paneer maggi', 80, 'Maggi', true),
    (black_pearl_cafe_id, 'Cheese Maggi', 'Cheese maggi', 80, 'Maggi', true),
    (black_pearl_cafe_id, 'Tandoori Paneer Maggi', 'Tandoori paneer maggi', 90, 'Maggi', true),
    (black_pearl_cafe_id, 'Veg Cheese Paneer Maggi', 'Veg cheese paneer maggi', 100, 'Maggi', true);
    
    -- ========================================
    -- PARATHA
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Aloo Paratha', 'Aloo paratha', 80, 'Paratha', true),
    (black_pearl_cafe_id, 'Aloo Cheese Paratha', 'Aloo cheese paratha', 90, 'Paratha', true),
    (black_pearl_cafe_id, 'Aloo Pyaz Paratha', 'Aloo pyaz paratha', 100, 'Paratha', true),
    (black_pearl_cafe_id, 'Pyaz Paratha', 'Pyaz paratha', 100, 'Paratha', true),
    (black_pearl_cafe_id, 'Mix Paratha', 'Mix paratha (Aloo, Cheese, Paneer, Pyaz)', 110, 'Paratha', true),
    (black_pearl_cafe_id, 'Paneer Cheese Paratha', 'Paneer cheese paratha', 120, 'Paratha', true),
    (black_pearl_cafe_id, 'Paneer Pyaz Paratha', 'Paneer pyaz paratha', 150, 'Paratha', true);
    
    -- ========================================
    -- SANDWICH
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Veg Grill Masala Sandwich', 'Veg grill masala sandwich', 60, 'Sandwich', true),
    (black_pearl_cafe_id, 'Veg Cheese Sandwich', 'Veg cheese sandwich', 80, 'Sandwich', true),
    (black_pearl_cafe_id, 'Bombay Sandwich', 'Bombay sandwich', 80, 'Sandwich', true),
    (black_pearl_cafe_id, 'Tandoori Paneer Sandwich', 'Tandoori paneer sandwich', 100, 'Sandwich', true),
    (black_pearl_cafe_id, 'Chocolate Sandwich', 'Chocolate sandwich', 100, 'Sandwich', true),
    (black_pearl_cafe_id, 'Pasta Sandwich', 'Pasta sandwich', 100, 'Sandwich', true);
    
    -- ========================================
    -- POTATO & SIZZLERS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'French Fries', 'French fries', 80, 'Potato & Sizzlers', true),
    (black_pearl_cafe_id, 'Peri Fries', 'Peri fries', 100, 'Potato & Sizzlers', true),
    (black_pearl_cafe_id, 'Chilli Potato', 'Chilli potato', 110, 'Potato & Sizzlers', true),
    (black_pearl_cafe_id, 'Cheese Loaded Fries', 'Cheese loaded fries', 120, 'Potato & Sizzlers', true),
    (black_pearl_cafe_id, 'Honey Chilli Potato', 'Honey chilli potato', 120, 'Potato & Sizzlers', true),
    (black_pearl_cafe_id, 'Chilli Paneer (Dry)', 'Chilli paneer (dry)', 170, 'Potato & Sizzlers', true);
    
    -- ========================================
    -- RICE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Veg Fried Rice', 'Veg fried rice', 100, 'Rice', true),
    (black_pearl_cafe_id, 'Garlic Chilli Rice', 'Garlic chilli rice', 110, 'Rice', true),
    (black_pearl_cafe_id, 'Schezwan Rice', 'Schezwan rice', 140, 'Rice', true);
    
    -- ========================================
    -- ROLLS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Veg Roll', 'Veg roll', 70, 'Rolls', true),
    (black_pearl_cafe_id, 'Cheese Roll', 'Cheese roll', 90, 'Rolls', true),
    (black_pearl_cafe_id, 'Tandoori Paneer Roll', 'Tandoori paneer roll', 100, 'Rolls', true),
    (black_pearl_cafe_id, 'Veg Cheese Roll', 'Veg cheese roll', 110, 'Rolls', true),
    (black_pearl_cafe_id, 'Spring Roll', 'Spring roll', 110, 'Rolls', true),
    (black_pearl_cafe_id, 'Paneer Tikka Roll', 'Paneer tikka roll', 120, 'Rolls', true),
    (black_pearl_cafe_id, 'Cheese Paneer Roll', 'Cheese paneer roll', 130, 'Rolls', true);
    
    -- ========================================
    -- BURGERS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Aloo Tikki Burger', 'Aloo tikki burger', 60, 'Burgers', true),
    (black_pearl_cafe_id, 'Cheese Burger', 'Cheese burger', 70, 'Burgers', true),
    (black_pearl_cafe_id, 'Crunchy Paneer Burger', 'Crunchy paneer burger', 90, 'Burgers', true),
    (black_pearl_cafe_id, 'Cheese Crunchy Paneer Burger', 'Cheese crunchy paneer burger', 110, 'Burgers', true);
    
    -- ========================================
    -- REGIONAL SPECIALS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Indoori Poha (M)', 'Indoori poha - Medium', 40, 'Regional Specials', true),
    (black_pearl_cafe_id, 'Indoori Poha (L)', 'Indoori poha - Large', 60, 'Regional Specials', true);
    
    -- ========================================
    -- MOMOS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Veg Steamed Momos', 'Veg steamed momos', 60, 'Momos', true),
    (black_pearl_cafe_id, 'Veg Fried Momos', 'Veg fried momos', 80, 'Momos', true),
    (black_pearl_cafe_id, 'Cheese Corn Steamed Momos', 'Cheese corn steamed momos', 80, 'Momos', true),
    (black_pearl_cafe_id, 'Cheese Corn Steamed Momos (Premium)', 'Cheese corn steamed momos - Premium', 90, 'Momos', true),
    (black_pearl_cafe_id, 'Veg Crunchy Momos', 'Veg crunchy momos', 90, 'Momos', true),
    (black_pearl_cafe_id, 'Paneer Steamed Momo', 'Paneer steamed momo', 100, 'Momos', true),
    (black_pearl_cafe_id, 'Paneer Fried Momos', 'Paneer fried momos', 120, 'Momos', true),
    (black_pearl_cafe_id, 'Crunchy Corn Steamed Momos', 'Crunchy corn steamed momos', 120, 'Momos', true),
    (black_pearl_cafe_id, 'Paneer Crunchy Momos', 'Paneer crunchy momos', 140, 'Momos', true);
    
    -- ========================================
    -- CHAAT
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Dahi Papdi Chaat', 'Dahi papdi chaat', 50, 'Chaat', true),
    (black_pearl_cafe_id, 'Bhel Puri', 'Bhel puri', 60, 'Chaat', true),
    (black_pearl_cafe_id, 'Tikki Chole Chaat', 'Tikki chole chaat', 70, 'Chaat', true),
    (black_pearl_cafe_id, 'Dahi Bhalle', 'Dahi bhalle', 70, 'Chaat', true);
    
    -- ========================================
    -- PIZZAS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Margherita Pizza', 'Margherita pizza', 120, 'Pizzas', true),
    (black_pearl_cafe_id, 'OTC Pizza', 'OTC pizza', 150, 'Pizzas', true),
    (black_pearl_cafe_id, 'Sweet Corn Pizza', 'Sweet corn pizza', 150, 'Pizzas', true),
    (black_pearl_cafe_id, 'Mexican Pizza', 'Mexican pizza', 170, 'Pizzas', true),
    (black_pearl_cafe_id, 'Peppy Paneer Pizza', 'Peppy paneer pizza', 170, 'Pizzas', true),
    (black_pearl_cafe_id, 'Tandoori Paneer Pizza', 'Tandoori paneer pizza', 190, 'Pizzas', true),
    (black_pearl_cafe_id, 'Pahadi Pizza', 'Pahadi pizza', 200, 'Pizzas', true),
    (black_pearl_cafe_id, 'Chef Special Pizza', 'Chef special pizza', 220, 'Pizzas', true);
    
    -- ========================================
    -- PASTA
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Red Sauce Pasta', 'Red sauce pasta (Spaghetti/Penne)', 120, 'Pasta', true),
    (black_pearl_cafe_id, 'Green Sauce Pasta', 'Green sauce pasta (Spaghetti/Penne)', 130, 'Pasta', true),
    (black_pearl_cafe_id, 'Creamy Alfredo Pasta', 'Creamy alfredo pasta (Spaghetti/Penne)', 140, 'Pasta', true);
    
    -- ========================================
    -- SOUP
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Tomato Soup', 'Tomato soup', 60, 'Soup', true),
    (black_pearl_cafe_id, 'Hot & Sour Soup', 'Hot & sour soup', 80, 'Soup', true);
    
    -- ========================================
    -- WAFFLES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Kit Kat Waffle', 'Kit Kat waffle', 130, 'Waffles', true),
    (black_pearl_cafe_id, 'Oreo Waffle', 'Oreo waffle', 130, 'Waffles', true),
    (black_pearl_cafe_id, 'Nutella Waffle', 'Nutella waffle', 150, 'Waffles', true),
    (black_pearl_cafe_id, 'Triple Chocolate Waffle', 'Triple chocolate waffle', 140, 'Waffles', true);
    
    -- ========================================
    -- BELGIAN CHOCOLATE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (black_pearl_cafe_id, 'Belgian Chocolate Milk', 'Belgian chocolate milk', 120, 'Belgian Chocolate', true),
    (black_pearl_cafe_id, 'Belgian Chocolate Dark', 'Belgian chocolate dark', 120, 'Belgian Chocolate', true);
    
    RAISE NOTICE 'Black Pearl Cafe successfully added/updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = black_pearl_cafe_id);
END $$;

-- Verify the cafe was created
SELECT 
    id, 
    name, 
    slug, 
    location_scope, 
    priority, 
    image_url,
    accepting_orders,
    is_active
FROM public.cafes 
WHERE slug = 'blackpearlcafe';

-- Count menu items by category
SELECT 
    category,
    COUNT(*) as item_count
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'blackpearlcafe')
GROUP BY category
ORDER BY category;

-- Show all menu items
SELECT 
    name,
    price,
    category
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'blackpearlcafe')
ORDER BY category, name;

