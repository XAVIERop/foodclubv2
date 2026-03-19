-- =====================================================
-- LIST OFF-CAMPUS CAFES (Need Coordinates)
-- =====================================================
-- Shows the 5 off-campus cafes that need coordinates
-- =====================================================

SELECT 
  'Off-Campus Cafes Needing Coordinates' as info,
  name,
  location,
  latitude,
  longitude,
  '❌ Needs coordinates' as status
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND (latitude IS NULL OR longitude IS NULL)
ORDER BY name;

-- Summary
SELECT 
  'Summary' as info,
  COUNT(*) as off_campus_cafes_needing_coords
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND (latitude IS NULL OR longitude IS NULL);


