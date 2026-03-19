-- =====================================================
-- COMPLETE DELIVERY SYSTEM SETUP
-- =====================================================
-- Final verification and setup checklist
-- =====================================================

-- 1. Verify all off-campus cafes have coordinates
SELECT 
  '✅ Step 1: Cafe Coordinates' as step,
  COUNT(*) as total_off_campus,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) as with_coords,
  CASE 
    WHEN COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) = COUNT(*)
      THEN '✅ All ready!'
    ELSE '❌ Some missing'
  END as status
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus';

-- 2. Check if riders exist
SELECT 
  '✅ Step 2: Delivery Riders' as step,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available_riders,
  COUNT(*) FILTER (WHERE is_active = true) as active_riders,
  CASE 
    WHEN COUNT(*) FILTER (WHERE status = 'available' AND is_active = true) >= 1
      THEN '✅ Ready!'
    ELSE '❌ Need to create riders'
  END as status
FROM public.delivery_riders;

-- 3. Overall system status
SELECT 
  '📊 SYSTEM STATUS' as summary,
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
  END as overall_status;

-- 4. List all off-campus cafes with coordinates
SELECT 
  'Off-Campus Cafes' as info,
  name,
  ROUND(latitude::numeric, 6) as latitude,
  ROUND(longitude::numeric, 6) as longitude,
  '✅ Ready for delivery' as status
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND latitude IS NOT NULL
  AND longitude IS NOT NULL
ORDER BY name;

-- 5. List available riders
SELECT 
  'Available Riders' as info,
  full_name,
  phone,
  vehicle_type,
  status,
  ROUND(current_latitude::numeric, 6) as latitude,
  ROUND(current_longitude::numeric, 6) as longitude
FROM public.delivery_riders
WHERE is_active = true
  AND status = 'available'
ORDER BY full_name;


