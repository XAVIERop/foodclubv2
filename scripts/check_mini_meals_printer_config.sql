-- Check Mini Meals printer configuration in database
-- Run this to verify the config exists and is correct

-- Step 1: Verify the cafe exists
SELECT 
  'CAFE INFO:' as section,
  id,
  name,
  slug,
  is_active
FROM public.cafes 
WHERE id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
   OR name ILIKE '%mini meals%'
LIMIT 1;

-- Step 2: Check printer config with exact query conditions used by code
-- The code queries: cafe_id = X AND is_active = true AND is_default = true
SELECT 
  'PRINTER CONFIG (with code query conditions):' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.created_at,
  cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.id = 'b09e9dcb-f7e2-4eac-87f1-a4555c4ecde7'
  AND cpc.is_active = true
  AND cpc.is_default = true;

-- Step 3: Check ALL printer configs for Mini Meals (including inactive ones)
SELECT 
  'ALL PRINTER CONFIGS (including inactive):' as section,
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
ORDER BY cpc.is_default DESC, cpc.is_active DESC, cpc.created_at DESC;

-- Step 4: Check RLS policies on cafe_printer_configs
SELECT 
  'RLS POLICIES:' as section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'cafe_printer_configs'
ORDER BY policyname;





