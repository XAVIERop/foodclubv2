-- Verify menu_categories table exists and check structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'menu_categories'
ORDER BY ordinal_position;

-- Check if any category orders exist for cafes
SELECT 
  mc.cafe_id,
  c.name as cafe_name,
  mc.category_name,
  mc.display_order,
  mc.created_at
FROM menu_categories mc
LEFT JOIN cafes c ON mc.cafe_id = c.id
ORDER BY mc.cafe_id, mc.display_order
LIMIT 20;



