-- =====================================================
-- DELIVERY SYSTEM - FINAL SETUP CHECK
-- =====================================================
-- Verify everything is ready for testing
-- =====================================================

-- 1. Check off-campus cafes with coordinates
SELECT 
  '1. Off-Campus Cafes' as check_item,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL) as with_coords,
  CASE 
    WHEN COUNT(*) FILTER (WHERE latitude IS NOT NULL) = COUNT(*) 
      THEN '✅ All ready'
    ELSE '❌ Some missing'
  END as status
FROM public.cafes
WHERE is_active = true AND location_scope = 'off_campus';

-- 2. Check delivery riders
SELECT 
  '2. Delivery Riders' as check_item,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE status = 'available') as available,
  COUNT(*) FILTER (WHERE is_active = true) as active,
  CASE 
    WHEN COUNT(*) FILTER (WHERE status = 'available' AND is_active = true) >= 1 
      THEN '✅ Ready'
    ELSE '❌ Need to create riders'
  END as status
FROM public.delivery_riders;

-- 3. Overall status
SELECT 
  '📊 OVERALL STATUS' as summary,
  CASE 
    WHEN 
      (SELECT COUNT(*) FROM public.cafes 
       WHERE is_active = true 
       AND location_scope = 'off_campus' 
       AND latitude IS NOT NULL) = 
      (SELECT COUNT(*) FROM public.cafes 
       WHERE is_active = true AND location_scope = 'off_campus')
      AND
      (SELECT COUNT(*) FROM public.delivery_riders 
       WHERE status = 'available' AND is_active = true) >= 1
    THEN '✅ READY TO TEST!'
    ELSE '❌ Missing prerequisites'
  END as system_status;

-- 4. Next steps
SELECT 
  '📋 NEXT STEPS' as info,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.delivery_riders WHERE is_active = true) = 0
      THEN '1. Create test riders (run quick_create_test_riders.sql)'
    WHEN (SELECT COUNT(*) FROM public.delivery_riders WHERE status = 'available' AND is_active = true) = 0
      THEN '2. Set riders to available status'
    ELSE '3. Test auto-assignment (place test order from off-campus cafe)'
  END as next_action;

