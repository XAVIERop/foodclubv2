-- Merge "Tandoor E Khaas (Non Veg)" into "Chicken Starters" for Banna's Chowki
-- This will move all 10 items from Tandoor E Khaas (Non Veg) to Chicken Starters

DO $$
DECLARE
    cafe_id_var UUID;
    updated_count INTEGER;
BEGIN
    -- Find Banna's Chowki cafe ID
    SELECT id INTO cafe_id_var
    FROM cafes
    WHERE LOWER(name) LIKE '%banna%chowki%' 
       OR LOWER(name) LIKE '%bannas%chowki%'
       OR slug = 'bannas-chowki'
       OR slug = 'bannaschowki'
    LIMIT 1;
    
    IF cafe_id_var IS NULL THEN
        RAISE EXCEPTION 'Cafe "Banna''s Chowki" not found!';
    END IF;
    
    RAISE NOTICE 'Found cafe: % (ID: %)', (SELECT name FROM cafes WHERE id = cafe_id_var), cafe_id_var;
    
    -- Check current counts
    RAISE NOTICE 'Current "Chicken Starters" items: %', 
        (SELECT COUNT(*) FROM menu_items WHERE cafe_id = cafe_id_var AND category = 'Chicken Starters');
    
    RAISE NOTICE 'Current "Tandoor E Khaas (Non Veg)" items: %', 
        (SELECT COUNT(*) FROM menu_items WHERE cafe_id = cafe_id_var AND category = 'Tandoor E Khaas (Non Veg)');
    
    -- Update all items from "Tandoor E Khaas (Non Veg)" to "Chicken Starters"
    UPDATE menu_items 
    SET category = 'Chicken Starters',
        updated_at = NOW()
    WHERE cafe_id = cafe_id_var 
      AND category = 'Tandoor E Khaas (Non Veg)';
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    RAISE NOTICE '✅ Updated % items from "Tandoor E Khaas (Non Veg)" to "Chicken Starters"', updated_count;
    
    -- Verify final count
    RAISE NOTICE 'Final "Chicken Starters" items: %', 
        (SELECT COUNT(*) FROM menu_items WHERE cafe_id = cafe_id_var AND category = 'Chicken Starters');
    
END $$;

-- Verify the merge
SELECT 
    category,
    COUNT(*) AS item_count,
    STRING_AGG(name, ', ' ORDER BY name) AS items
FROM menu_items mi
INNER JOIN cafes c ON mi.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND category IN ('Chicken Starters', 'Tandoor E Khaas (Non Veg)')
GROUP BY category
ORDER BY category;



