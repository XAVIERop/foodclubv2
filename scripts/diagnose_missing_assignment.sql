-- =====================================================
-- DIAGNOSE MISSING ASSIGNMENT
-- =====================================================
-- Run this after placing an order at Amor and confirming it
-- This will check all possible reasons why assignment didn't appear
-- =====================================================

-- 1. Check if Amor is an off-campus cafe
SELECT 
  '1. Cafe Location Scope Check' as check_type,
  c.id,
  c.name,
  c.location_scope,
  CASE 
    WHEN c.location_scope = 'off_campus' THEN '✅ Off-campus (should assign rider)'
    ELSE '❌ Not off-campus (no rider needed)'
  END as status
FROM public.cafes c
WHERE LOWER(c.name) LIKE '%amor%'
LIMIT 1;

-- 2. Check if Amor has coordinates
SELECT 
  '2. Cafe Coordinates Check' as check_type,
  c.name,
  c.latitude,
  c.longitude,
  CASE 
    WHEN c.latitude IS NOT NULL AND c.longitude IS NOT NULL THEN '✅ Has coordinates'
    ELSE '❌ Missing coordinates (assignment will fail)'
  END as status
FROM public.cafes c
WHERE LOWER(c.name) LIKE '%amor%'
LIMIT 1;

-- 3. Check latest confirmed order from Amor
SELECT 
  '3. Latest Order Check' as check_type,
  o.id,
  o.order_number,
  o.status,
  o.delivery_rider_id,
  o.created_at,
  c.name as cafe_name,
  c.location_scope,
  CASE 
    WHEN o.status = 'confirmed' THEN '✅ Order is confirmed'
    ELSE '❌ Order not confirmed'
  END as order_status,
  CASE 
    WHEN o.delivery_rider_id IS NOT NULL THEN '✅ Already has rider assigned'
    ELSE '⚠️ No rider assigned yet'
  END as rider_status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE LOWER(c.name) LIKE '%amor%'
ORDER BY o.created_at DESC
LIMIT 1;

-- 4. Check if assignment was created
SELECT 
  '4. Assignment Check' as check_type,
  da.id as assignment_id,
  da.status,
  da.order_id,
  da.rider_id,
  dr.full_name as rider_name,
  o.order_number,
  CASE 
    WHEN da.id IS NOT NULL THEN '✅ Assignment exists'
    ELSE '❌ No assignment found'
  END as status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_assignments da ON da.order_id = o.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE LOWER(c.name) LIKE '%amor%'
  AND o.status = 'confirmed'
ORDER BY o.created_at DESC
LIMIT 1;

-- 5. Check if riders are available
SELECT 
  '5. Available Riders Check' as check_type,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available_riders,
  COUNT(*) FILTER (WHERE status = 'busy') as busy_riders,
  COUNT(*) FILTER (WHERE is_active = true) as active_riders,
  CASE 
    WHEN COUNT(*) FILTER (WHERE status = 'available' AND is_active = true) > 0 THEN '✅ Riders available'
    ELSE '❌ No available riders'
  END as status
FROM public.delivery_riders;

-- 6. Check if trigger exists
SELECT 
  '6. Trigger Check' as check_type,
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing,
  CASE 
    WHEN trigger_name IS NOT NULL THEN '✅ Trigger exists'
    ELSE '❌ Trigger missing'
  END as status
FROM information_schema.triggers
WHERE trigger_name = 'auto_assign_delivery_trigger'
  AND event_object_table = 'orders';

-- 7. Check if function exists
SELECT 
  '7. Function Check' as check_type,
  routine_name,
  routine_type,
  CASE 
    WHEN routine_name IS NOT NULL THEN '✅ Function exists'
    ELSE '❌ Function missing'
  END as status
FROM information_schema.routines
WHERE routine_name IN ('auto_assign_delivery_rider', 'trigger_auto_assign_delivery')
  AND routine_schema = 'public';

-- 8. Check trigger function logic (should only assign for off-campus)
SELECT 
  '8. Trigger Function Logic' as check_type,
  pg_get_functiondef(oid) as function_definition
FROM pg_proc
WHERE proname = 'trigger_auto_assign_delivery'
LIMIT 1;

-- 9. Summary - All checks together
SELECT 
  '=== SUMMARY ===' as summary,
  (SELECT COUNT(*) FROM public.cafes WHERE LOWER(name) LIKE '%amor%' AND location_scope = 'off_campus') as amor_is_off_campus,
  (SELECT COUNT(*) FROM public.cafes WHERE LOWER(name) LIKE '%amor%' AND latitude IS NOT NULL AND longitude IS NOT NULL) as amor_has_coords,
  (SELECT COUNT(*) FROM public.orders o JOIN public.cafes c ON o.cafe_id = c.id WHERE LOWER(c.name) LIKE '%amor%' AND o.status = 'confirmed') as has_confirmed_order,
  (SELECT COUNT(*) FROM public.delivery_riders WHERE status = 'available' AND is_active = true) as available_riders,
  (SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_name = 'auto_assign_delivery_trigger') as trigger_exists;

