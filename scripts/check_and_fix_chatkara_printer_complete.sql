-- Complete Check and Fix for Chatkara Printer Configuration
-- This will check current status and fix if needed
-- Run this in Supabase SQL Editor

-- Step 1: Find Chatkara cafe ID(s)
SELECT 
  'CHATKARA CAFE ID(s):' as section,
  id,
  name,
  slug,
  is_active,
  created_at
FROM public.cafes 
WHERE name ILIKE '%chatkara%'
   OR name = 'Chatkara'
   OR name = 'CHATKARA'
ORDER BY created_at DESC;

-- Step 2: Check if ANY printer config exists for Chatkara
SELECT 
  'EXISTING PRINTER CONFIGS (ALL):' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printnode_printer_id as current_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at,
  cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
   OR c.name = 'CHATKARA'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 3: Test the exact query that the code uses
SELECT 
  'CODE QUERY TEST (is_active=true, is_default=true):' as section,
  cpc.*
FROM public.cafe_printer_configs cpc
WHERE cpc.cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
     OR name = 'CHATKARA'
)
AND cpc.is_active = true
AND cpc.is_default = true;

-- Step 4: Delete ALL existing configs for Chatkara (clean slate)
DELETE FROM public.cafe_printer_configs 
WHERE cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
     OR name = 'CHATKARA'
);

-- Step 5: Insert new printer configuration with correct printer ID
-- Using the first Chatkara cafe found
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
    'POS-80-Series – 75071830' as printer_name,
    'pixel_thermal' as printer_type,
    'browser' as connection_type,
    75071830 as printnode_printer_id, -- New printer ID
    80 as paper_width,
    8 as print_density,
    true as auto_cut,
    true as is_active,
    true as is_default,
    NOW() as created_at,
    NOW() as updated_at
FROM public.cafes c
WHERE (c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
   OR c.name = 'CHATKARA')
  AND c.is_active = true
ORDER BY c.created_at ASC
LIMIT 1;

-- Step 6: Verify the new configuration
SELECT 
  'NEW CONFIG VERIFICATION:' as section,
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
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
   OR c.name = 'CHATKARA'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 7: Test the exact query the code uses (should return 1 row)
SELECT 
  'FINAL CODE QUERY TEST:' as section,
  COUNT(*) as config_count,
  MAX(printnode_printer_id) as printer_id,
  MAX(printer_name) as printer_name,
  BOOL_AND(is_active) as all_active,
  BOOL_AND(is_default) as all_default
FROM public.cafe_printer_configs cpc
WHERE cpc.cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
     OR name = 'CHATKARA'
)
AND cpc.is_active = true
AND cpc.is_default = true;

-- Step 8: Show summary
SELECT 
  '✅ Setup Complete!' as status,
  'If config_count = 1 and printer_id = 75071830, then database is ready' as verification,
  'Next: Update VITE_CHATKARA_PRINTNODE_API_KEY in Vercel and redeploy' as next_step;





