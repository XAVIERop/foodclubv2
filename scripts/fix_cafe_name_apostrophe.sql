-- =====================================================
-- FIX: Cafe Names with Apostrophes
-- =====================================================
-- In SQL, apostrophes in strings must be escaped by doubling them
-- 'Banna's Chowki' → 'Banna''s Chowki'
-- =====================================================

-- Correct syntax for updating Banna's Chowki:
UPDATE public.cafes
SET 
  latitude = 26.838836967292668, 
  longitude = 75.56421833331105
WHERE name = 'Banna''s Chowki'  -- Note: Two single quotes for apostrophe
  AND location_scope = 'off_campus';

-- Verify the update
SELECT 
  name,
  latitude,
  longitude,
  location_scope,
  '✅ Updated' as status
FROM public.cafes
WHERE name = 'Banna''s Chowki';


