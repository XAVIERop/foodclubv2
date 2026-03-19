-- =====================================================
-- 📝 EXAMPLES: MODIFY ITEMS SPECIFICALLY FOR SWJ
-- =====================================================
-- This script shows examples of how to modify items for SWJ event
-- Run the add_swj_specific_modifications.sql first to add the columns
-- =====================================================

-- Example 1: Set custom SWJ price for a specific item
-- (If swj_price is NULL, it auto-calculates 10% markup)
UPDATE public.menu_items
SET swj_price = 250.00
WHERE name ILIKE '%chicken fried rice%'
  AND cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1);

-- Example 2: Hide an item from SWJ page (set available_for_swj = false)
UPDATE public.menu_items
SET available_for_swj = false
WHERE name ILIKE '%mutton%'
  AND cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1);

-- Example 3: Set SWJ-specific name for an item
UPDATE public.menu_items
SET swj_name = 'SWJ Special Chicken Biryani'
WHERE name ILIKE '%chicken biryani%'
  AND cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1);

-- Example 4: Set SWJ-specific description
UPDATE public.menu_items
SET swj_description = 'Special SWJ edition with extra spices and premium ingredients!'
WHERE name ILIKE '%chicken biryani%'
  AND cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1);

-- Example 5: Modify multiple items for a specific cafe
UPDATE public.menu_items
SET 
  swj_price = price * 1.15,  -- 15% markup instead of default 10%
  swj_name = 'SWJ ' || name,  -- Add "SWJ" prefix to name
  swj_description = COALESCE(description, '') || ' - Special SWJ Edition!'
WHERE cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%kokoro%' LIMIT 1)
  AND category = 'Main Course';

-- Example 6: Show all items with SWJ modifications for a cafe
SELECT 
  name,
  swj_name,
  price as regular_price,
  swj_price,
  description as regular_description,
  swj_description,
  available_for_swj,
  CASE 
    WHEN swj_price IS NULL THEN ROUND(price * 1.10) 
    ELSE swj_price 
  END as final_swj_price
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1)
ORDER BY category, name;

-- Example 7: Reset all SWJ modifications for a cafe (use regular values)
UPDATE public.menu_items
SET 
  swj_price = NULL,
  swj_name = NULL,
  swj_description = NULL,
  available_for_swj = true
WHERE cafe_id = (SELECT id FROM cafes WHERE name ILIKE '%banna%chowki%' LIMIT 1);

