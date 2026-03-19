-- Verify Mini Meals setup before running printer config
-- Run this first to confirm the cafe_id

-- Step 1: Check if Mini Meals cafe exists and get its ID
SELECT 
  'MINI MEALS CAFE VERIFICATION:' as section,
  id,
  name,
  slug,
  type,
  location,
  is_active,
  created_at
FROM public.cafes 
WHERE id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR name ILIKE '%mini meals%'
   OR name = 'Mini Meals'
   OR name = 'MINI MEALS'
ORDER BY name;

-- Step 2: Check if any printer config already exists for Mini Meals
SELECT 
  'EXISTING PRINTER CONFIG:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 3: Show all printers for Mini Meals account reference
SELECT 'All PrintNode configurations for reference' as note;





