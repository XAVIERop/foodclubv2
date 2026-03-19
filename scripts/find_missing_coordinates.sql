-- =====================================================
-- FIND CAFES STILL NEEDING COORDINATES
-- =====================================================
-- Shows which 3 off-campus cafes still need coordinates
-- =====================================================

-- Show cafes that still need coordinates
SELECT 
  'Cafes Needing Coordinates' as info,
  name,
  location,
  latitude,
  longitude,
  '❌ Add coordinates from Google Maps' as action
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND (latitude IS NULL OR longitude IS NULL)
ORDER BY name;

-- Show cafes that already have coordinates (for reference)
SELECT 
  'Cafes with Coordinates ✅' as info,
  name,
  latitude,
  longitude
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND latitude IS NOT NULL 
  AND longitude IS NOT NULL
ORDER BY name;


