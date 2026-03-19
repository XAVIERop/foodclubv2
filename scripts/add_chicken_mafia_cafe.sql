-- =====================================================
-- ADD CHICKEN MAFIA CAFE
-- =====================================================
-- This script adds Chicken Mafia as an off-campus cafe
-- and adds all menu items based on the provided menu
-- =====================================================

DO $$
DECLARE
    chicken_mafia_cafe_id UUID;
BEGIN
    -- Check if Chicken Mafia Cafe exists, if not create it
    SELECT id INTO chicken_mafia_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%chicken%mafia%' OR slug = 'chickenmafia';
    
    -- If cafe doesn't exist, create it
    IF chicken_mafia_cafe_id IS NULL THEN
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
            accept_delivery_orders,
            accept_table_orders,
            priority,
            location_scope,
            is_active,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            'Chicken Mafia',
            'chickenmafia',
            'Cafe',
            'Delicious vegetarian, egg, and non-vegetarian dishes including rolls, biryani, curry, and combos. Bulk and party orders accepted!',
            'Manipal University Road, Jaipur, Rajasthan',
            '0000000000', -- Update with actual phone number
            '10:00 AM - 11:00 PM', -- Update with actual hours
            NULL, -- Update with actual image URL when available
            true,
            true,
            false, -- Off-campus cafe, typically delivery only
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );
        
        -- Get the newly created cafe ID
        SELECT id INTO chicken_mafia_cafe_id FROM public.cafes WHERE slug = 'chickenmafia';
    ELSE
        -- Update existing cafe
        UPDATE public.cafes
        SET
            name = 'Chicken Mafia',
            slug = 'chickenmafia',
            type = 'Cafe',
            description = 'Delicious vegetarian, egg, and non-vegetarian dishes including rolls, biryani, curry, and combos. Bulk and party orders accepted!',
            location = 'Manipal University Road, Jaipur, Rajasthan',
            phone = '0000000000', -- Update with actual phone number
            hours = '10:00 AM - 11:00 PM', -- Update with actual hours
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = chicken_mafia_cafe_id;
    END IF;
    
    -- Clear existing menu items for Chicken Mafia Cafe
    DELETE FROM public.menu_items WHERE cafe_id = chicken_mafia_cafe_id;
    
    RAISE NOTICE 'Chicken Mafia Cafe ID: %', chicken_mafia_cafe_id;
    
    -- ========================================
    -- VEGETARIAN & EGG DELIGHTS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Veg. Roll', 'Vegetarian roll', 60, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Veg Maggi', 'Vegetarian maggi', 60, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Omlette', 'Egg omlette', 60, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Bhurji', 'Scrambled eggs', 60, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Tomato Rice', 'Tomato rice', 80, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Maggi', 'Egg maggi', 80, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Roll', 'Egg roll', 80, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Biryani', 'Egg biryani', 100, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Tomato Egg Rice', 'Tomato egg rice', 100, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Curry', 'Egg curry', 120, 'Vegetarian & Egg Delights', true),
    (chicken_mafia_cafe_id, 'Egg Chowmein', 'Egg chowmein', 140, 'Vegetarian & Egg Delights', true);
    
    -- ========================================
    -- COMBOS (VEGETARIAN & EGG DELIGHTS)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Egg Bhurji + Roti', 'Egg bhurji with roti', 120, 'Combos', true),
    (chicken_mafia_cafe_id, 'Egg Biryani + Raita', 'Egg biryani with raita', 140, 'Combos', true),
    (chicken_mafia_cafe_id, 'Egg Curry Rice', 'Egg curry with rice', 150, 'Combos', true),
    (chicken_mafia_cafe_id, 'Egg Curry + Roti', 'Egg curry with roti', 150, 'Combos', true);
    
    -- ========================================
    -- NON-VEGETARIAN & COMBOS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Chicken Roll', 'Chicken roll', 100, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Maggi Chicken', 'Chicken maggi', 120, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Chicken Biryani', 'Chicken biryani', 120, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Tomato Chicken Biryani', 'Tomato chicken biryani', 130, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Chicken Curry (Half)', 'Half portion chicken curry', 150, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Crispy Wings (6 PCS)', '6 pieces crispy chicken wings', 180, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Chicken Chowmein', 'Chicken chowmein', 180, 'Non-Vegetarian', true),
    (chicken_mafia_cafe_id, 'Chicken Curry (Full)', 'Full portion chicken curry', 280, 'Non-Vegetarian', true);
    
    -- ========================================
    -- COMBOS (STUDENTS SPECIAL)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Chicken Biryani + Coke', 'Chicken biryani with coke', 160, 'Combos', true),
    (chicken_mafia_cafe_id, 'Chicken Biryani + Raita', 'Chicken biryani with raita', 160, 'Combos', true),
    (chicken_mafia_cafe_id, 'Chicken Curry + Roti', 'Chicken curry with roti', 180, 'Combos', true),
    (chicken_mafia_cafe_id, 'Chicken Curry + Rice', 'Chicken curry with rice', 180, 'Combos', true);
    
    -- ========================================
    -- SIDES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Tea', 'Hot tea', 20, 'Sides', true),
    (chicken_mafia_cafe_id, 'Coffee', 'Hot coffee', 30, 'Sides', true),
    (chicken_mafia_cafe_id, 'Cold Coffee', 'Cold coffee', 60, 'Sides', true),
    (chicken_mafia_cafe_id, 'Poha', 'Poha', 40, 'Sides', true),
    (chicken_mafia_cafe_id, 'Water Bottle', 'Water bottle', 20, 'Sides', true),
    (chicken_mafia_cafe_id, 'Butter Milk', 'Buttermilk', 30, 'Sides', true),
    (chicken_mafia_cafe_id, 'Coke', 'Coca Cola', 50, 'Sides', true),
    (chicken_mafia_cafe_id, 'Green Salad', 'Green salad', 60, 'Sides', true),
    (chicken_mafia_cafe_id, 'Plain Dahi', 'Plain yogurt', 60, 'Sides', true),
    (chicken_mafia_cafe_id, 'Onion Raita', 'Onion raita', 80, 'Sides', true),
    (chicken_mafia_cafe_id, 'Red Bull', 'Red Bull energy drink', 130, 'Sides', true),
    (chicken_mafia_cafe_id, 'Ice Cream', 'Ice cream (On MRP)', 0, 'Sides', true); -- Price varies, set to 0 or update with base price
    
    -- ========================================
    -- ROTI & RICE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Tawa Roti', 'Tawa roti', 10, 'Roti & Rice', true),
    (chicken_mafia_cafe_id, 'Steam Rice', 'Steamed rice', 60, 'Roti & Rice', true),
    (chicken_mafia_cafe_id, 'Jeera Rice', 'Jeera rice', 70, 'Roti & Rice', true);
    
    -- ========================================
    -- THALI
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (chicken_mafia_cafe_id, 'Veg. Thali', 'Vegetarian thali', 100, 'Thali', true),
    (chicken_mafia_cafe_id, 'Non Veg. Thali', 'Non-vegetarian thali', 220, 'Thali', true);
    
    RAISE NOTICE 'Chicken Mafia Cafe successfully added/updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = chicken_mafia_cafe_id);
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
    accept_delivery_orders,
    accept_table_orders,
    is_active
FROM public.cafes 
WHERE slug = 'chickenmafia';

-- Count menu items by category
SELECT 
    category,
    COUNT(*) as item_count
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'chickenmafia')
GROUP BY category
ORDER BY category;

-- Show all menu items
SELECT 
    name,
    price,
    category
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'chickenmafia')
ORDER BY category, name;


