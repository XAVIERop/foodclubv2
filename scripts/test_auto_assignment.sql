-- =====================================================
-- TEST AUTO-ASSIGNMENT FUNCTION
-- =====================================================
-- This script tests the auto-assignment functionality
-- =====================================================

-- Step 1: Check if we have cafes with coordinates
SELECT 
  'Step 1: Cafes with coordinates' as test_step,
  COUNT(*) as cafes_with_coords,
  STRING_AGG(name, ', ') as cafe_names
FROM public.cafes
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Step 2: Check if we have delivery riders
SELECT 
  'Step 2: Delivery Riders' as test_step,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available_riders,
  COUNT(*) FILTER (WHERE status = 'busy') as busy_riders,
  COUNT(*) FILTER (WHERE is_active = true) as active_riders
FROM public.delivery_riders;

-- Step 3: Check if we have any orders ready for assignment
SELECT 
  'Step 3: Orders ready for assignment' as test_step,
  COUNT(*) as orders_ready,
  STRING_AGG(order_number, ', ') as order_numbers
FROM public.orders
WHERE status = 'confirmed' 
  AND delivery_rider_id IS NULL
  AND delivery_assigned_at IS NULL;

-- Step 4: Test the auto-assignment function manually
-- Replace 'ORDER_ID_HERE' with an actual order ID from step 3
DO $$
DECLARE
  v_test_order_id UUID;
  v_result JSON;
BEGIN
  -- Get first confirmed order without rider
  SELECT id INTO v_test_order_id
  FROM public.orders
  WHERE status = 'confirmed' 
    AND delivery_rider_id IS NULL
  LIMIT 1;
  
  IF v_test_order_id IS NULL THEN
    RAISE NOTICE 'No orders available for testing. Create a test order first.';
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
  ELSE
    RAISE NOTICE '❌ Auto-assignment FAILED: %', v_result->>'message';
  END IF;
END $$;

-- Step 5: Check assignments created
SELECT 
  'Step 5: Delivery Assignments' as test_step,
  COUNT(*) as total_assignments,
  COUNT(*) FILTER (WHERE status = 'assigned') as assigned,
  COUNT(*) FILTER (WHERE status = 'accepted') as accepted,
  COUNT(*) FILTER (WHERE status = 'delivered') as delivered
FROM public.delivery_assignments;

-- Step 6: View recent assignments
SELECT 
  da.id as assignment_id,
  o.order_number,
  dr.full_name as rider_name,
  da.status,
  da.distance_km,
  da.total_earnings,
  da.assigned_at
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
JOIN public.delivery_riders dr ON da.rider_id = dr.id
ORDER BY da.assigned_at DESC
LIMIT 5;

-- Summary
SELECT 
  '📊 TEST SUMMARY' as summary,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.cafes WHERE latitude IS NOT NULL) > 0 
      AND (SELECT COUNT(*) FROM public.delivery_riders WHERE is_active = true) > 0
    THEN '✅ System ready for testing'
    ELSE '❌ Missing prerequisites (cafe coordinates or riders)'
  END as status;


