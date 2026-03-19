-- =====================================================
-- 🍕 HIDE PIZZA CRUST CATEGORY ITEMS
-- =====================================================
-- This script hides the "Choice of Pizza Crust" category items
-- from the normal menu display. These will be shown as selectors
-- for pizza items instead.
-- =====================================================

DO $$
DECLARE
  new_york_pizzeria_cafe_id UUID;
BEGIN
  -- Find New York Pizzeria cafe
  SELECT id INTO new_york_pizzeria_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%new york pizzeria%'
     OR LOWER(name) LIKE '%newyork pizzeria%'
  LIMIT 1;
  
  IF new_york_pizzeria_cafe_id IS NULL THEN
    RAISE EXCEPTION 'New York Pizzeria cafe not found!';
  END IF;
  
  RAISE NOTICE '✅ Found New York Pizzeria cafe: %', new_york_pizzeria_cafe_id;
  
  -- Hide crust category items from normal menu display
  -- They will still exist in the database but won't show as separate items
  UPDATE public.menu_items
  SET available_for_normal_order = false
  WHERE cafe_id = new_york_pizzeria_cafe_id
    AND category = 'Choice of Pizza Crust';
  
  RAISE NOTICE '✅ Hidden "Choice of Pizza Crust" category items from normal menu display';
  
END $$;

-- Verify the changes
SELECT 
  name,
  category,
  price,
  available_for_normal_order,
  is_available
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%new york pizzeria%' LIMIT 1)
  AND category = 'Choice of Pizza Crust';

SELECT '✅ Pizza crust category items hidden successfully!' as status;

