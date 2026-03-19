-- =====================================================
-- FIX accepting_orders FIELD FOR ALL CAFES
-- =====================================================
-- This script updates accepting_orders to be true if EITHER
-- accept_delivery_orders OR accept_table_orders is true
-- =====================================================

UPDATE public.cafes
SET 
  accepting_orders = (
    COALESCE(accept_delivery_orders, true) = true 
    OR 
    COALESCE(accept_table_orders, true) = true
  ),
  updated_at = NOW()
WHERE 
  -- Only update cafes where accepting_orders doesn't match the calculated value
  accepting_orders != (
    COALESCE(accept_delivery_orders, true) = true 
    OR 
    COALESCE(accept_table_orders, true) = true
  );

-- Show summary of what was updated
SELECT 
  'Summary:' as status,
  COUNT(*) FILTER (WHERE accepting_orders = true AND (COALESCE(accept_delivery_orders, true) = true OR COALESCE(accept_table_orders, true) = true)) as cafes_accepting_orders,
  COUNT(*) FILTER (WHERE accepting_orders = false AND COALESCE(accept_delivery_orders, true) = false AND COALESCE(accept_table_orders, true) = false) as cafes_closed,
  COUNT(*) as total_cafes
FROM public.cafes
WHERE is_active = true;

-- Show Koko'ro specifically
SELECT 
  'Koko''ro Status:' as status,
  name,
  accepting_orders,
  accept_delivery_orders,
  accept_table_orders,
  CASE 
    WHEN accepting_orders = true AND (COALESCE(accept_delivery_orders, true) = true OR COALESCE(accept_table_orders, true) = true) THEN '✅ Should show as OPEN'
    WHEN accepting_orders = false AND COALESCE(accept_delivery_orders, true) = false AND COALESCE(accept_table_orders, true) = false THEN '❌ Should show as CLOSED'
    ELSE '⚠️ MISMATCH - needs fixing'
  END as homepage_status
FROM public.cafes
WHERE LOWER(name) LIKE '%koko%ro%' OR slug = 'kokoro';

SELECT '✅ Fix complete! Homepage should now reflect correct status.' as status;

