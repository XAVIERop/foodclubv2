-- =====================================================
-- VERIFY DELIVERY ORDER FLOW FIXES
-- =====================================================
-- Run this script to verify all delivery fixes are applied
-- =====================================================

-- 1. Check if 'ready' status exists in order_status enum
SELECT 
  'Enum Values Check' as check_type,
  enumlabel as status_value,
  enumsortorder as sort_order
FROM pg_enum
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'order_status')
ORDER BY enumsortorder;

-- 2. Verify trigger exists
SELECT 
  'Trigger Check' as check_type,
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgenabled as enabled,
  CASE 
    WHEN tgenabled = 'O' THEN 'Enabled'
    WHEN tgenabled = 'D' THEN 'Disabled'
    ELSE 'Unknown'
  END as status
FROM pg_trigger
WHERE tgname = 'sync_order_status_on_assignment_update_trigger';

-- 3. Verify trigger function exists
SELECT 
  'Function Check' as check_type,
  proname as function_name,
  prokind as function_type,
  CASE 
    WHEN prokind = 'f' THEN 'Function'
    WHEN prokind = 'p' THEN 'Procedure'
    ELSE 'Unknown'
  END as type
FROM pg_proc
WHERE proname = 'sync_order_status_on_assignment_update';

-- 4. Check if delivery_maps_link column exists
SELECT 
  'Column Check' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'orders'
  AND column_name = 'delivery_maps_link';

-- 5. Summary
SELECT 
  'Summary' as check_type,
  (SELECT COUNT(*) FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'order_status') AND enumlabel = 'ready') as ready_status_exists,
  (SELECT COUNT(*) FROM pg_trigger WHERE tgname = 'sync_order_status_on_assignment_update_trigger') as trigger_exists,
  (SELECT COUNT(*) FROM pg_proc WHERE proname = 'sync_order_status_on_assignment_update') as function_exists,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'delivery_maps_link') as delivery_maps_link_exists;

