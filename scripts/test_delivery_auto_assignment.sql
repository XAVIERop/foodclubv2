-- =====================================================
-- TEST DELIVERY AUTO-ASSIGNMENT
-- =====================================================
-- Complete test of the auto-assignment system
-- =====================================================

-- Step 1: Verify prerequisites
SELECT 
  '📊 Prerequisites Check' as step,
  (SELECT COUNT(*) FROM public.cafes 
   WHERE location_scope = 'off_campus' 
   AND latitude IS NOT NULL) as cafes_with_coords,
  (SELECT COUNT(*) FROM public.delivery_riders 
   WHERE status = 'available' AND is_active = true) as available_riders,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.cafes 
          WHERE location_scope = 'off_campus' 
          AND latitude IS NOT NULL) >= 1
      AND (SELECT COUNT(*) FROM public.delivery_riders 
           WHERE status = 'available' AND is_active = true) >= 1
    THEN '✅ Ready to test!'
    ELSE '❌ Missing prerequisites'
  END as status;

-- Step 2: Check for orders ready to test
SELECT 
  '📦 Orders Ready for Testing' as step,
  o.id as order_id,
  o.order_number,
  c.name as cafe_name,
  c.location_scope,
  o.status,
  o.delivery_rider_id,
  CASE 
    WHEN o.status = 'confirmed' AND o.delivery_rider_id IS NULL 
      AND c.location_scope = 'off_campus'
    THEN '✅ Ready for auto-assignment'
    WHEN o.delivery_rider_id IS NOT NULL
    THEN '✅ Already assigned'
    WHEN c.location_scope = 'ghs'
    THEN '⏭️  GHS cafe (no rider needed)'
    ELSE '❌ Not ready'
  END as assignment_status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.status = 'confirmed'
ORDER BY o.created_at DESC
LIMIT 5;

-- Step 3: Manually test auto-assignment (if no orders ready)
-- Uncomment and replace ORDER_ID with an actual order ID
/*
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
    AND o.delivery_rider_id IS NULL
    AND c.location_scope = 'off_campus'
  LIMIT 1;
  
  IF v_test_order_id IS NULL THEN
    RAISE NOTICE 'No orders available for testing. Place an order from an off-campus cafe first.';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Testing auto-assignment for order: %', v_test_order_id;
  
  -- Call the auto-assignment function
  SELECT auto_assign_delivery_rider(v_test_order_id) INTO v_result;
  
  RAISE NOTICE 'Result: %', v_result;
  
  -- Check the result
  IF (v_result->>'success')::boolean THEN
    RAISE NOTICE '✅ Auto-assignment SUCCESS!';
    RAISE NOTICE '   Assignment ID: %', v_result->>'assignment_id';
    RAISE NOTICE '   Rider ID: %', v_result->>'rider_id';
    RAISE NOTICE '   Distance: % km', v_result->>'distance_km';
    RAISE NOTICE '   Earnings: %', v_result->'earnings';
  ELSE
    RAISE NOTICE '❌ Auto-assignment FAILED: %', v_result->>'message';
  END IF;
END $$;
*/

-- Step 4: View recent assignments
SELECT 
  '📋 Recent Assignments' as step,
  o.order_number,
  c.name as cafe_name,
  dr.full_name as rider_name,
  da.status as assignment_status,
  ROUND(da.distance_km::numeric, 2) as distance_km,
  da.total_earnings,
  da.assigned_at
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_assignments da ON da.order_id = o.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE c.location_scope = 'off_campus'
ORDER BY o.created_at DESC
LIMIT 10;

-- Step 5: Summary
SELECT 
  '✅ TEST SUMMARY' as summary,
  (SELECT COUNT(*) FROM public.delivery_assignments) as total_assignments,
  (SELECT COUNT(*) FROM public.delivery_assignments WHERE status = 'assigned') as assigned,
  (SELECT COUNT(*) FROM public.delivery_assignments WHERE status = 'accepted') as accepted,
  (SELECT COUNT(*) FROM public.delivery_assignments WHERE status = 'delivered') as delivered,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.delivery_assignments) > 0
    THEN '✅ System is working!'
    ELSE '⏳ No assignments yet - place an order to test'
  END as status;


