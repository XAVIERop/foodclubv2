-- =====================================================
-- UPDATE KISSAN FRESH MENU ITEM IMAGES
-- =====================================================
-- This script updates image URLs for Kissan Fresh menu items
-- =====================================================

DO $$
DECLARE
    kissan_fresh_cafe_id UUID;
BEGIN
    -- Get Kissan Fresh cafe ID
    SELECT id INTO kissan_fresh_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';
    
    IF kissan_fresh_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Kissan Fresh cafe not found. Please run add_kissan_fresh_cafe.sql first.';
    END IF;
    
    -- Update images for each fruit item
    -- Watermelon
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2151567341.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%watermelon%';
    
    -- Grapes
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/21766.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%grapes%'
        AND LOWER(name) NOT LIKE '%black%';
    
    -- Pineapple
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2150408046.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%pineapple%';
    
    -- Black Grapes
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/59236.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%black%grapes%';
    
    -- Orange
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/130935.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%orange%';
    
    -- Strawberry
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2734.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%strawberry%';
    
    -- Kiwi
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/27246.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%kiwi%';
    
    -- Apple
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/124059.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%apple%';
    
    -- Dragon Fruit
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2151566445.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%dragon%fruit%';
    
    -- Banana
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/1172.jpg',
        updated_at = NOW()
    WHERE cafe_id = kissan_fresh_cafe_id
        AND LOWER(name) LIKE '%banana%';
    
    RAISE NOTICE 'Successfully updated images for Kissan Fresh menu items';
END $$;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Show all menu items with their images
SELECT 
    'VERIFICATION' as query_type,
    mi.name,
    mi.image_url,
    CASE 
        WHEN mi.image_url IS NOT NULL THEN '✅ Has Image'
        ELSE '❌ No Image'
    END as image_status
FROM public.menu_items mi
JOIN public.cafes c ON mi.cafe_id = c.id
WHERE c.slug = 'kissanfresh'
ORDER BY mi.name;

-- Count items with and without images
SELECT 
    'IMAGE STATUS' as query_type,
    COUNT(*) as total_items,
    COUNT(mi.image_url) as items_with_images,
    COUNT(*) - COUNT(mi.image_url) as items_without_images
FROM public.menu_items mi
JOIN public.cafes c ON mi.cafe_id = c.id
WHERE c.slug = 'kissanfresh';

