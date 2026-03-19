-- =====================================================
-- ADD COORDINATES FOR OFF-CAMPUS CAFES ONLY
-- =====================================================
-- IMPORTANT: Only off-campus cafes need coordinates
-- GHS cafes don't need coordinates (no delivery riders)
-- =====================================================

-- Check which cafes need coordinates
SELECT 
  'Cafes Needing Coordinates' as info,
  name,
  location_scope,
  latitude,
  longitude,
  CASE 
    WHEN location_scope = 'off_campus' AND (latitude IS NULL OR longitude IS NULL) 
      THEN '❌ Needs coordinates'
    WHEN location_scope = 'off_campus' AND latitude IS NOT NULL 
      THEN '✅ Has coordinates'
    WHEN location_scope = 'ghs' 
      THEN '⏭️  Skip (GHS cafe - no rider needed)'
    ELSE '❓ Unknown'
  END as status
FROM public.cafes
WHERE is_active = true
ORDER BY 
  CASE WHEN location_scope = 'off_campus' AND (latitude IS NULL OR longitude IS NULL) THEN 1 ELSE 2 END,
  name;

-- Show only off-campus cafes that need coordinates
SELECT 
  'Off-Campus Cafes Needing Coordinates' as info,
  name,
  location,
  latitude,
  longitude
FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
  AND (latitude IS NULL OR longitude IS NULL)
ORDER BY name;

-- =====================================================
-- UPDATE TEMPLATE
-- =====================================================
-- Only update OFF-CAMPUS cafes
-- Get coordinates from Google Maps
-- =====================================================

-- Example: Update an off-campus cafe
/*
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name'
  AND location_scope = 'off_campus';
*/

-- =====================================================
-- BULK UPDATE (only off-campus cafes)
-- =====================================================
-- Replace coordinates below with actual values from Google Maps
-- Only include off-campus cafes in this list
-- =====================================================

/*
UPDATE public.cafes
SET 
  latitude = CASE name
    WHEN 'Amor' THEN 26.XXXX
    WHEN 'Banna''s Chowki' THEN 26.XXXX
    WHEN 'BG The Food Cart' THEN 26.XXXX
    -- Add other off-campus cafes here
    ELSE latitude
  END,
  longitude = CASE name
    WHEN 'Amor' THEN 75.XXXX
    WHEN 'Banna''s Chowki' THEN 75.XXXX
    WHEN 'BG The Food Cart' THEN 75.XXXX
    -- Add other off-campus cafes here
    ELSE longitude
  END
WHERE location_scope = 'off_campus'
  AND name IN ('Amor', 'Banna''s Chowki', 'BG The Food Cart', ...);
*/

-- Verify after updating
SELECT 
  'Verification' as info,
  location_scope,
  COUNT(*) as total_cafes,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL) as with_coords,
  COUNT(*) FILTER (WHERE latitude IS NULL) as without_coords
FROM public.cafes
WHERE is_active = true
GROUP BY location_scope;


