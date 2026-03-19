-- Fix Mini Meals Receipt Printing
-- This ensures the printer config exists with correct settings for both KOT and Receipt

-- Step 1: Check current config status
SELECT 
  'CURRENT CONFIG STATUS:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printnode_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR c.name ILIKE '%mini meals%'
ORDER BY cpc.is_default DESC, cpc.is_active DESC;

-- Step 2: Delete any existing configs (to ensure clean state)
DELETE FROM public.cafe_printer_configs 
WHERE cafe_id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR cafe_id IN (
    SELECT id FROM public.cafes 
    WHERE name ILIKE '%mini meals%'
       OR name = 'Mini Meals'
   );

-- Step 3: Insert the correct printer configuration
INSERT INTO public.cafe_printer_configs (
    cafe_id,
    printer_name,
    printer_type,
    connection_type,
    printnode_printer_id,
    paper_width,
    print_density,
    auto_cut,
    is_active,
    is_default,
    created_at,
    updated_at
)
SELECT 
    c.id as cafe_id,
    'POS80 Printer – 74756354' as printer_name,
    'pixel_thermal' as printer_type,
    'browser' as connection_type,
    74756354 as printnode_printer_id,
    80 as paper_width,
    8 as print_density,
    true as auto_cut,
    true as is_active,
    true as is_default,
    NOW() as created_at,
    NOW() as updated_at
FROM public.cafes c
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR (c.name ILIKE '%mini meals%' OR c.name = 'Mini Meals')
LIMIT 1;

-- Step 4: Verify the configuration was created correctly
SELECT 
  'VERIFIED CONFIG:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id,
  cpc.paper_width,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at,
  cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR c.name ILIKE '%mini meals%'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 5: Test query (matches exactly what the code does)
SELECT 
  'TEST QUERY (matches code):' as section,
  cpc.*
FROM public.cafe_printer_configs cpc
WHERE cpc.cafe_id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
  AND cpc.is_active = true
  AND cpc.is_default = true;

-- Step 6: Final verification
SELECT 
  '✅ Setup Complete!' as status,
  COUNT(*) as config_count,
  COUNT(CASE WHEN is_active = true AND is_default = true THEN 1 END) as active_default_count,
  MAX(printnode_printer_id) as printer_id
FROM public.cafe_printer_configs
WHERE cafe_id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7';





