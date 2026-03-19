-- Update Chatkara to use new PrintNode account
-- Run this AFTER creating the new PrintNode account and getting the new API key and printer ID
-- 
-- STEPS:
-- 1. Create new PrintNode account for Chatkara
-- 2. Get the new API key from PrintNode dashboard
-- 3. Get the new printer ID (look at Printers list in PrintNode dashboard)
-- 4. Update VITE_CHATKARA_PRINTNODE_API_KEY in Vercel with the new API key
-- 5. Run this script with the new printer ID

-- Step 1: Check current Chatkara printer config
SELECT 
  'CURRENT CHATKARA CONFIG:' as section,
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
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;

-- Step 2: Update printer ID to new PrintNode account's printer ID
-- REPLACE 'NEW_PRINTER_ID_HERE' with the actual new printer ID from PrintNode
UPDATE public.cafe_printer_configs 
SET 
  printnode_printer_id = NEW_PRINTER_ID_HERE, -- REPLACE THIS with actual printer ID
  printer_name = 'Chatkara POS80 Printer (New Account)', -- Optional: update name to indicate new account
  updated_at = NOW()
WHERE cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
)
AND is_active = true
AND is_default = true;

-- Step 3: Verify the update
SELECT 
  'UPDATED CHATKARA CONFIG:' as section,
  cpc.id,
  c.name as cafe_name,
  c.id as cafe_id,
  cpc.printer_name,
  cpc.printer_type,
  cpc.connection_type,
  cpc.printnode_printer_id as new_printer_id,
  cpc.is_active,
  cpc.is_default,
  cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON cpc.cafe_id = c.id
WHERE c.name ILIKE '%chatkara%'
   OR c.name = 'Chatkara'
ORDER BY cpc.is_default DESC, cpc.updated_at DESC;

-- Step 4: Summary
SELECT 
  '✅ Chatkara printer ID updated!' as status,
  COUNT(*) as config_count,
  MAX(printnode_printer_id) as new_printer_id
FROM public.cafe_printer_configs
WHERE cafe_id IN (
  SELECT id FROM public.cafes 
  WHERE name ILIKE '%chatkara%'
     OR name = 'Chatkara'
)
AND is_active = true
AND is_default = true;

-- IMPORTANT NOTES:
-- 1. After running this script, also update Vercel environment variable:
--    VITE_CHATKARA_PRINTNODE_API_KEY = <new-api-key-from-printnode>
-- 2. Redeploy Vercel after updating the environment variable
-- 3. Formatting code (KOT and receipt) remains unchanged - only credentials change
-- 4. Test printing after deployment to ensure everything works





