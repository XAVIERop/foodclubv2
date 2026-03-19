-- Quick check: Does the function have commission and distance parameters?
SELECT 
  p.proname as function_name,
  pg_get_function_arguments(p.oid) as full_signature
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'create_order_with_items';

-- Check specifically for commission and distance parameters
SELECT 
  CASE 
    WHEN pg_get_function_arguments(p.oid) LIKE '%p_commission_amount%' 
         AND pg_get_function_arguments(p.oid) LIKE '%p_delivery_distance_km%' 
    THEN '✅ Function has commission and distance parameters'
    ELSE '❌ Function is missing commission or distance parameters - Run update_order_function_commission_distance.sql'
  END as status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'create_order_with_items';

