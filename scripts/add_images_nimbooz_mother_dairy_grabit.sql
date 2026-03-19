-- Add image URLs for Nimbooz and Mother Dairy Milkshake items in Grabit
-- This script updates the image_url field for these specific items

DO $$
DECLARE
    grabit_cafe_id UUID;
    rows_updated INTEGER := 0;
BEGIN
    -- Get Grabit cafe ID
    SELECT id INTO grabit_cafe_id
    FROM public.cafes
    WHERE LOWER(name) LIKE '%grabit%'
       OR LOWER(slug) = 'grabit'
    LIMIT 1;

    IF grabit_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Grabit cafe not found. Cannot update images.';
    END IF;

    RAISE NOTICE 'Updating images for Nimbooz and Mother Dairy Milkshake in Grabit (cafe_id=%)', grabit_cafe_id;

    -- Update Nimbooz items (various sizes/flavors)
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Grocery/Products/Nimbooz%20350ml.webp',
        updated_at = NOW()
    WHERE cafe_id = grabit_cafe_id 
      AND (name ILIKE '%nimbooz%' OR name ILIKE '%numbooz%')
      AND (image_url IS NULL OR image_url = '' OR image_url = '/menu_hero.png');
    GET DIAGNOSTICS rows_updated = ROW_COUNT;
    RAISE NOTICE 'Updated % Nimbooz item(s)', rows_updated;

    -- Update Mother Dairy Milkshake items
    UPDATE public.menu_items
    SET image_url = 'https://ik.imagekit.io/foodclub/Grocery/mother%20dairy%20logo.webp',
        updated_at = NOW()
    WHERE cafe_id = grabit_cafe_id 
      AND name ILIKE '%mother dairy%milkshake%'
      AND (image_url IS NULL OR image_url = '' OR image_url = '/menu_hero.png');
    GET DIAGNOSTICS rows_updated = ROW_COUNT;
    RAISE NOTICE 'Updated % Mother Dairy Milkshake item(s)', rows_updated;

    -- Verify the updates
    RAISE NOTICE '=== VERIFICATION ===';
    SELECT 
        name,
        category,
        CASE 
            WHEN image_url IS NULL OR image_url = '' OR image_url = '/menu_hero.png' THEN '❌ No image'
            ELSE '✅ Has image'
        END as image_status,
        image_url
    FROM public.menu_items
    WHERE cafe_id = grabit_cafe_id
      AND (
          name ILIKE '%nimbooz%' 
          OR name ILIKE '%numbooz%'
          OR name ILIKE '%mother dairy%milkshake%'
      )
    ORDER BY name;

END $$;

