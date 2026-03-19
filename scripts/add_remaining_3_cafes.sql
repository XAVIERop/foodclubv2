-- =====================================================
-- ADD COORDINATES FOR REMAINING 3 CAFES
-- =====================================================
-- Template to add coordinates for the 3 cafes still missing them
-- =====================================================

-- First, see which cafes need coordinates
SELECT 
  name,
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
-- 1. Search: "Cafe Name Manipal University Jaipur" on Google Maps
-- 2. Right-click → "What's here?"
-- 3. Copy coordinates (lat, lng)
-- 4. Update below and run
-- =====================================================

-- Template (replace Cafe Name and coordinates):
/*
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name'  -- Escape apostrophes: 'Banna''s Chowki'
  AND location_scope = 'off_campus';
*/

-- Example for cafes with apostrophes:
/*
-- If cafe name has apostrophe, use two single quotes:
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Banna''s Chowki'  -- Two single quotes for apostrophe
  AND location_scope = 'off_campus';
*/

-- Verify after updating
SELECT 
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
ORDER BY 
  CASE WHEN latitude IS NULL THEN 1 ELSE 0 END,
  name;


