-- =====================================================
-- VERIFY CAFE COORDINATES
-- =====================================================
-- Check if all off-campus cafes have coordinates
-- =====================================================

-- Check off-campus cafes
SELECT 
  'Off-Campus Cafes' as info,
  name,
  latitude,
  longitude,
  CASE 
    WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN '✅ Ready'
    ELSE '❌ Needs coordinates'
  END as status
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
ORDER BY name;

-- Summary
SELECT 
  'Summary' as info,
  COUNT(*) as total_off_campus,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) as with_coords,
  COUNT(*) FILTER (WHERE latitude IS NULL OR longitude IS NULL) as without_coords,
  CASE 
    WHEN COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) = COUNT(*)
      THEN '✅ All ready!'
    ELSE '❌ Some still need coordinates'
  END as overall_status
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus';


