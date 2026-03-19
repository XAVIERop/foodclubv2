-- Update Chatkara to use new PrintNode account
-- Email: chatkara.foodclub@gmail.com
-- API Key: [ROTATED_SECRET_FROM_VAULT]
-- Printer ID: 75071830 (POS-80-Series)
-- Run this in Supabase SQL Editor

-- Step 1: Check current Chatkara printer config
SELECT 
  'CURRENT CHATKARA CONFIG:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id as current_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
   OR c.name = 'CHATKARA'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 2: Delete any existing configs for Chatkara (to start fresh)
DELETE FROM public.cafe_printer_configs 
WHERE cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
     OR name = 'CHATKARA'
);

-- Step 3: Insert new printer configuration with new printer ID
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
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
   OR c.name = 'CHATKARA'
LIMIT 1;

-- Step 4: Verify the update
SELECT 
  'UPDATED CHATKARA CONFIG:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id as new_printer_id,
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

-- Step 5: Test query (matches exactly what the code does)
SELECT 
  'TEST QUERY (matches code):' as section,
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

-- Step 6: Final verification
SELECT 
  '✅ Chatkara printer ID updated!' as status,
  COUNT(*) as config_count,
  MAX(printnode_printer_id) as new_printer_id,
  MAX(printer_name) as printer_name
FROM public.cafe_printer_configs
WHERE cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
     OR name = 'CHATKARA'
)
AND is_active = true
AND is_default = true;

-- IMPORTANT: After running this script, also update Vercel environment variable:
-- VITE_CHATKARA_PRINTNODE_API_KEY = [ROTATED_SECRET_FROM_VAULT]
-- Then redeploy Vercel





