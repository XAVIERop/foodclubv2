-- Setup Mini Meals PrintNode Configuration (UPSERT Version)
-- This script configures or updates Mini Meals with POS80 Printer (74756354)
-- Run this in Supabase Dashboard → SQL Editor

-- Step 1: Verify Mini Meals cafe exists
SELECT 
  'MINI MEALS CAFE STATUS:' as section,
  id,
  name,
  type,
  location,
  is_active
FROM public.cafes 
WHERE name ILIKE '%mini meals%'
   OR name = 'Mini Meals'
   OR name = 'MINI MEALS';

-- Step 2: UPSERT Mini Meals printer configuration
-- This will insert if not exists, or update if exists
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
WHERE (c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS')
  AND NOT EXISTS (
    SELECT 1 FROM public.cafe_printer_configs cpc2
    WHERE cpc2.cafe_id = c.id AND cpc2.is_default = true
  )
ON CONFLICT (cafe_id, is_default) 
WHERE is_default = true
DO UPDATE SET
    printer_name = EXCLUDED.printer_name,
    printer_type = EXCLUDED.printer_type,
    connection_type = EXCLUDED.connection_type,
    printnode_printer_id = EXCLUDED.printnode_printer_id,
    paper_width = EXCLUDED.paper_width,
    print_density = EXCLUDED.print_density,
    auto_cut = EXCLUDED.auto_cut,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- Alternative: If the ON CONFLICT doesn't work, use a simpler approach
-- First, deactivate any existing default configs
UPDATE public.cafe_printer_configs 
SET is_default = false, is_active = false, updated_at = NOW()
WHERE cafe_id IN (
    SELECT id FROM public.cafes 
    WHERE name ILIKE '%mini meals%'
       OR name = 'Mini Meals'
       OR name = 'MINI MEALS'
) AND is_default = true;

-- Then insert the new default config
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
WHERE (c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS')
  AND NOT EXISTS (
    SELECT 1 FROM public.cafe_printer_configs cpc2
    WHERE cpc2.cafe_id = c.id AND cpc2.is_default = true AND cpc2.is_active = true
  );

-- Step 3: Verify the configuration
SELECT 
  'MINI MEALS PRINTER CONFIG (VERIFIED):' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id,
  cpc.paper_width,
  cpc.print_density,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at,
  cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE (c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS')
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 4: Summary
SELECT 
  'SETUP SUMMARY:' as section,
  COUNT(*) as total_configs,
  COUNT(CASE WHEN cpc.is_active = true THEN 1 END) as active_configs,
  COUNT(CASE WHEN cpc.is_default = true AND cpc.is_active = true THEN 1 END) as default_active_configs,
  MAX(cpc.printnode_printer_id) as printer_id,
  STRING_AGG(DISTINCT cpc.printer_name, ', ') as printer_names
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE (c.name ILIKE '%mini meals%'
   OR c.name = 'Mini Meals'
   OR c.name = 'MINI MEALS');

SELECT '✅ Mini Meals printer configuration setup complete!' as final_status;





