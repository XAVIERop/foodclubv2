-- Setup Mini Meals PrintNode Configuration
-- This script configures Mini Meals with POS80 Printer (74756354)
-- Run this in Supabase Dashboard → SQL Editor

-- Step 1: Verify Mini Meals cafe exists and get its ID
SELECT 
  'MINI MEALS CAFE STATUS:' as section,
  id,
  name,
  type,
  location,
  is_active,
  created_at
FROM public.cafes 
WHERE name ILIKE '%mini meals%'
   OR name = 'Mini Meals'
   OR name = 'MINI MEALS';

-- Step 2: Delete any existing configs for Mini Meals (to start fresh)
-- Use the specific cafe_id if known, otherwise find by name
DELETE FROM public.cafe_printer_configs 
WHERE cafe_id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR cafe_id IN (
    SELECT id FROM public.cafes 
    WHERE name ILIKE '%mini meals%'
       OR name = 'Mini Meals'
       OR name = 'MINI MEALS'
);

-- Step 3: Insert Mini Meals printer configuration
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
    74756354 as printnode_printer_id, -- POS80 Printer ID
    80 as paper_width,
    8 as print_density,
    true as auto_cut,
    true as is_active,
    true as is_default,
    NOW() as created_at,
    NOW() as updated_at
FROM public.cafes c
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS';

-- Step 4: Verify the configuration was created
SELECT 
  'MINI MEALS PRINTER CONFIG:' as section,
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
  cpc.created_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 5: Summary
SELECT 
  'SUMMARY:' as section,
  COUNT(*) as total_configs,
  COUNT(CASE WHEN cpc.is_active = true THEN 1 END) as active_configs,
  COUNT(CASE WHEN cpc.is_default = true THEN 1 END) as default_configs,
  MAX(cpc.printnode_printer_id) as printer_id
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS';

-- Step 6: Show all printers for reference (to verify printer ID exists)
SELECT 'ALL AVAILABLE PRINTER CONFIGS:' as section, 
       c.name as cafe_name,
       cpc.printer_name,
       cpc.printnode_printer_id,
       cpc.connection_type,
       cpc.is_active
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
ORDER BY c.name;

