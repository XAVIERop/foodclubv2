-- =====================================================
-- ADD KISSAN FRESH CAFE
-- =====================================================
-- This script adds Kissan Fresh as a fruit delivery cafe
-- and adds all menu items based on the provided price list
-- =====================================================

DO $$
DECLARE
    kissan_fresh_cafe_id UUID;
BEGIN
    -- Check if Kissan Fresh cafe exists, if not create it
    SELECT id INTO kissan_fresh_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';
    
    -- If cafe doesn't exist, create it
    IF kissan_fresh_cafe_id IS NULL THEN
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
            'Kissan Fresh',
            'kissanfresh',
            'Fruit Store',
            'Fresh fruits delivered to your doorstep! We offer a wide variety of fresh, seasonal fruits including bananas, strawberries, pineapples, watermelons, grapes, apples, dragon fruit, kiwi, oranges, and custom mix fruit boxes. Delivery available every day from 9 AM to 9 PM.',
            'Manipal University, Jaipur, Rajasthan',
            '9251047959',
            '9:00 AM - 9:00 PM',
            NULL, -- Update with actual image URL when available
            true,
            true,
            false, -- Fruit delivery service, typically delivery only
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );
        
        -- Get the newly created cafe ID
        SELECT id INTO kissan_fresh_cafe_id FROM public.cafes WHERE slug = 'kissanfresh';
    ELSE
        -- Update existing cafe
        UPDATE public.cafes
        SET
            name = 'Kissan Fresh',
            slug = 'kissanfresh',
            type = 'Fruit Store',
            description = 'Fresh fruits delivered to your doorstep! We offer a wide variety of fresh, seasonal fruits including bananas, strawberries, pineapples, watermelons, grapes, apples, dragon fruit, kiwi, oranges, and custom mix fruit boxes. Delivery available every day from 9 AM to 9 PM.',
            location = 'Manipal University, Jaipur, Rajasthan',
            phone = '9251047959',
            hours = '9:00 AM - 9:00 PM',
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = kissan_fresh_cafe_id;
    END IF;
    
    -- Clear existing menu items for Kissan Fresh
    DELETE FROM public.menu_items WHERE cafe_id = kissan_fresh_cafe_id;
    
    RAISE NOTICE 'Kissan Fresh Cafe ID: %', kissan_fresh_cafe_id;
    
    -- ========================================
    -- FRESH FRUITS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available) VALUES
    (kissan_fresh_cafe_id, 'Banana (per kg)', 'केला - Fresh bananas per kg', 30, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Strawberry (per box)', 'स्ट्रॉबेरी - Fresh strawberries per box', 30, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Pineapple (per box)', 'अनानास - Fresh pineapple per box', 30, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Watermelon (per box)', 'तरबूज - Fresh watermelon per box', 20, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Grapes (per box)', 'अंगूर - Fresh grapes per box', 40, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Black Grapes (per box)', 'काले अंगूर - Fresh black grapes per box', 50, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Dragon Fruit (per piece)', 'ड्रॅगन फ्रूट - Fresh dragon fruit per piece', 80, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Apple (per kg)', 'सेब - Fresh apples per kg', 140, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Mix Fruit Box', 'मिक्स फ्रूट बॉक्स - Assorted fresh fruits box', 50, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Orange (per box)', 'संतरा - Fresh oranges per box', 30, 'Fresh Fruits', true),
    (kissan_fresh_cafe_id, 'Kiwi (per piece)', 'कीवी - Fresh kiwi per piece', 25, 'Fresh Fruits', true);
    
    RAISE NOTICE 'Kissan Fresh Cafe successfully added/updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = kissan_fresh_cafe_id);
END $$;

-- Verify the cafe was created
SELECT 
    id, 
    name, 
    slug, 
    type,
    location_scope, 
    priority, 
    phone,
    hours,
    image_url,
    accepting_orders,
    accept_delivery_orders,
    is_active
FROM public.cafes 
WHERE slug = 'kissanfresh';

-- Count menu items by category
SELECT 
    category,
    COUNT(*) as item_count
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'kissanfresh')
GROUP BY category
ORDER BY category;

-- Show all menu items with prices
SELECT 
    name,
    description,
    price,
    category
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'kissanfresh')
ORDER BY category, price, name;

