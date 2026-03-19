-- =====================================================
-- FINAL DELIVERY SYSTEM TEST
-- =====================================================
-- Complete test of the delivery system
-- =====================================================

-- 1. System Status Check
SELECT 
  '📊 SYSTEM STATUS' as check,
  (SELECT COUNT(*) FROM public.cafes 
   WHERE location_scope = 'off_campus' 
   AND latitude IS NOT NULL) as off_campus_cafes_with_coords,
  (SELECT COUNT(*) FROM public.delivery_riders 
   WHERE status = 'available' AND is_active = true) as available_riders,
  CASE 
    WHEN 
      (SELECT COUNT(*) FROM public.cafes 
       WHERE location_scope = 'off_campus' 
       AND latitude IS NOT NULL) >= 1
      AND
      (SELECT COUNT(*) FROM public.delivery_riders 
       WHERE status = 'available' AND is_active = true) >= 1
    THEN '✅ READY TO TEST!'
    ELSE '❌ Missing prerequisites'
  END as system_status;

-- 2. Test Auto-Assignment Function Manually
-- Replace ORDER_ID with an actual confirmed order from an off-campus cafe
DO $$
DECLARE
  v_test_order_id UUID;
  v_result JSON;
BEGIN
  -- Get first confirmed order from off-campus cafe without rider
  SELECT o.id INTO v_test_order_id
  FROM public.orders o
  JOIN public.cafes c ON o.cafe_id = c.id
  WHERE o.status = 'confirmed' 
    AND c.location_scope = 'off_campus'
    AND o.delivery_rider_id IS NULL
  LIMIT 1;
  
  IF v_test_order_id IS NULL THEN
    RAISE NOTICE '⚠️  No orders available for testing.';
    RAISE NOTICE '   Place a test order from an off-campus cafe and confirm it.';
    RETURN;
  END IF;
  
  RAISE NOTICE '🧪 Testing auto-assignment for order: %', v_test_order_id;
  
  -- Call the auto-assignment function
  SELECT auto_assign_delivery_rider(v_test_order_id) INTO v_result;
  
  -- Check the result
  IF (v_result->>'success')::boolean THEN
    RAISE NOTICE '✅ Auto-assignment SUCCESS!';
    RAISE NOTICE '   Assignment ID: %', v_result->>'assignment_id';
    RAISE NOTICE '   Rider ID: %', v_result->>'rider_id';
    RAISE NOTICE '   Distance: % km', v_result->>'distance_km';
    RAISE NOTICE '   Earnings: %', v_result->'earnings'->>'total_earnings';
  ELSE
    RAISE NOTICE '❌ Auto-assignment FAILED: %', v_result->>'message';
  END IF;
END $$;

-- 3. Check Recent Assignments
SELECT 
  'Recent Assignments' as info,
  o.order_number,
  c.name as cafe_name,
  dr.full_name as rider_name,
  da.status,
  ROUND(da.distance_km::numeric, 2) as distance_km,
  da.total_earnings,
  da.assigned_at
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
ORDER BY da.assigned_at DESC
LIMIT 5;

-- 4. Check Orders Ready for Assignment
SELECT 
  'Orders Ready for Assignment' as info,
  o.order_number,
  c.name as cafe_name,
  o.status,
  o.delivery_rider_id,
  CASE 
    WHEN o.delivery_rider_id IS NULL THEN '⏳ Waiting for assignment'
    ELSE '✅ Assigned'
  END as assignment_status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.status = 'confirmed'
  AND c.location_scope = 'off_campus'
ORDER BY o.created_at DESC
LIMIT 5;

-- 5. Summary
SELECT 
  '📋 SUMMARY' as summary,
  (SELECT COUNT(*) FROM public.delivery_assignments) as total_assignments,
  (SELECT COUNT(*) FROM public.delivery_assignments WHERE status = 'assigned') as assigned,
  (SELECT COUNT(*) FROM public.delivery_assignments WHERE status = 'delivered') as delivered,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.delivery_assignments) > 0
      THEN '✅ System is working!'
    ELSE '⏳ No assignments yet - place a test order'
  END as status;

