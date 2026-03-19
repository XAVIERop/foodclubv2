-- =====================================================
-- QUICK ADD COORDINATES FOR OFF-CAMPUS CAFES
-- =====================================================
-- This script helps you add coordinates for the 5 off-campus cafes
-- Get coordinates from Google Maps for each cafe
-- =====================================================

-- First, see which cafes need coordinates
SELECT 
  name,
  location,
  'Get coordinates from Google Maps' as instruction
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND (latitude IS NULL OR longitude IS NULL)
ORDER BY name;

-- =====================================================
-- UPDATE TEMPLATE
-- =====================================================
-- For each cafe above:
-- 1. Search on Google Maps: "Cafe Name Manipal University Jaipur"
-- 2. Right-click → "What's here?"
-- 3. Copy coordinates (lat, lng)
-- 4. Update below and run
-- =====================================================

-- Example updates (replace with actual coordinates):
/*
-- Cafe 1
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name 1' AND location_scope = 'off_campus';

-- Cafe 2
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name 2' AND location_scope = 'off_campus';

-- Cafe 3
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name 3' AND location_scope = 'off_campus';

-- Cafe 4
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name 4' AND location_scope = 'off_campus';

-- Cafe 5
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name 5' AND location_scope = 'off_campus';
*/

-- Verify after updating
SELECT 
  name,
  location_scope,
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


