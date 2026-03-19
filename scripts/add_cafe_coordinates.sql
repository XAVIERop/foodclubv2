-- =====================================================
-- ADD CAFE COORDINATES
-- =====================================================
-- This script helps you add coordinates to cafes
-- All cafes are on Google Maps - get coordinates from there
-- =====================================================

-- Check current status
SELECT 
  'Current Status' as info,
  COUNT(*) as total_cafes,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL) as cafes_with_coords,
  COUNT(*) FILTER (WHERE latitude IS NULL OR longitude IS NULL) as cafes_needing_coords
FROM public.cafes
WHERE is_active = true;

-- Show cafes that need coordinates
SELECT 
  id,
  name,
  location,
  latitude,
  longitude,
  'Needs coordinates' as status
FROM public.cafes
WHERE (latitude IS NULL OR longitude IS NULL)
  AND is_active = true
ORDER BY name;

-- =====================================================
-- HOW TO ADD COORDINATES:
-- =====================================================
-- 1. Go to Google Maps
-- 2. Search for the cafe name
-- 3. Right-click on the location → "What's here?"
-- 4. Copy the coordinates (lat, lng)
-- 5. Update using the template below:
-- =====================================================

-- TEMPLATE: Update cafe coordinates
-- Replace 'CAFE_NAME' with actual cafe name
-- Replace LATITUDE and LONGITUDE with actual coordinates

/*
UPDATE public.cafes
SET 
  latitude = 26.8432,  -- Replace with actual latitude
  longitude = 75.5659   -- Replace with actual longitude
WHERE name = 'CAFE_NAME';
*/

-- =====================================================
-- EXAMPLE: Update a cafe (uncomment and modify)
-- =====================================================

-- Example for a cafe near MUJ:
-- UPDATE public.cafes
-- SET latitude = 26.8432, longitude = 75.5659
-- WHERE name = 'Example Cafe Name';

-- =====================================================
-- BULK UPDATE (if you have coordinates for multiple cafes)
-- =====================================================

-- You can update multiple cafes at once:
/*
UPDATE public.cafes
SET 
  latitude = CASE 
    WHEN name = 'Cafe 1' THEN 26.8432
    WHEN name = 'Cafe 2' THEN 26.8440
    WHEN name = 'Cafe 3' THEN 26.8450
    ELSE latitude
  END,
  longitude = CASE 
    WHEN name = 'Cafe 1' THEN 75.5659
    WHEN name = 'Cafe 2' THEN 75.5660
    WHEN name = 'Cafe 3' THEN 75.5670
    ELSE longitude
  END
WHERE name IN ('Cafe 1', 'Cafe 2', 'Cafe 3');
*/

-- Verify after updating
SELECT 
  'After Update' as info,
  name,
  latitude,
  longitude,
  CASE 
    WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN '✅ Ready'
    ELSE '❌ Needs coordinates'
  END as status
FROM public.cafes
WHERE is_active = true
ORDER BY name;


