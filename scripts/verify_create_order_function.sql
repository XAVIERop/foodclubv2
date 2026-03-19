-- =====================================================
-- 🔍 VERIFY create_order_with_items FUNCTION
-- =====================================================
-- This script checks if the function exists and has the correct signature
-- Run this in production/preview to diagnose order creation issues
-- =====================================================

-- Check if function exists
SELECT 
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as return_type,
  CASE 
    WHEN p.prosecdef THEN 'SECURITY DEFINER'
    ELSE 'SECURITY INVOKER'
  END as security_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'create_order_with_items';

-- Check function permissions
SELECT 
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name = 'create_order_with_items';

-- Check if function has commission and distance parameters
SELECT 
  p.proname,
  pg_get_function_arguments(p.oid) as full_signature
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'create_order_with_items'
  AND (
    pg_get_function_arguments(p.oid) LIKE '%p_commission_amount%'
    OR pg_get_function_arguments(p.oid) LIKE '%p_delivery_distance_km%'
  );

-- Test the function with minimal parameters (should work)
DO $$
DECLARE
  test_result JSON;
BEGIN
  -- Try calling with minimal required parameters
  SELECT create_order_with_items(
    '00000000-0000-0000-0000-000000000001'::UUID, -- test user_id
    (SELECT id FROM cafes LIMIT 1), -- any cafe_id
    100.00, -- p_total_amount
    'OFF_CAMPUS', -- p_delivery_block
    '[]'::JSONB -- empty order_items (will fail but shows if function exists)
  ) INTO test_result;
  
  RAISE NOTICE 'Function exists and is callable. Result: %', test_result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Function test error: %', SQLERRM;
END $$;

SELECT '✅ Function verification complete. Check the results above.' as status;

