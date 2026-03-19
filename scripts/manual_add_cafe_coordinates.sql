-- =====================================================
-- MANUAL CAFE COORDINATES UPDATE
-- =====================================================
-- Instructions:
-- 1. Open Google Maps
-- 2. Search for each cafe
-- 3. Right-click on location → "What's here?"
-- 4. Copy coordinates (lat, lng)
-- 5. Replace the 26.XXXX and 75.XXXX below with actual values
-- 6. Run this script in Supabase SQL Editor
-- =====================================================

-- Update all cafes with coordinates
-- Replace the coordinates below with actual values from Google Maps

UPDATE public.cafes
SET 
  latitude = CASE name
    WHEN 'Amor' THEN 26.XXXX
    WHEN 'Banna''s Chowki' THEN 26.XXXX
    WHEN 'BG The Food Cart' THEN 26.XXXX
    WHEN 'CHATKARA' THEN 26.XXXX
    WHEN 'COOK HOUSE' THEN 26.XXXX
    WHEN 'Dev Sweets & Snacks' THEN 26.XXXX
    WHEN 'Dialog' THEN 26.XXXX
    WHEN 'FOOD COURT' THEN 26.XXXX
    WHEN 'Grabit' THEN 26.XXXX
    WHEN 'Koko''ro' THEN 26.XXXX
    WHEN 'Let''s Go Live' THEN 26.XXXX
    WHEN 'Mini Meals' THEN 26.XXXX
    WHEN 'Munch Box' THEN 26.XXXX
    WHEN 'New York Pizzeria' THEN 26.XXXX
    WHEN 'Pizza Bakers' THEN 26.XXXX
    WHEN 'Punjabi Tadka' THEN 26.XXXX
    WHEN 'STARDOM Café & Lounge' THEN 26.XXXX
    WHEN 'Taste of India' THEN 26.XXXX
    WHEN 'The Kitchen & Curry' THEN 26.XXXX
    ELSE latitude
  END,
  longitude = CASE name
    WHEN 'Amor' THEN 75.XXXX
    WHEN 'Banna''s Chowki' THEN 75.XXXX
    WHEN 'BG The Food Cart' THEN 75.XXXX
    WHEN 'CHATKARA' THEN 75.XXXX
    WHEN 'COOK HOUSE' THEN 75.XXXX
    WHEN 'Dev Sweets & Snacks' THEN 75.XXXX
    WHEN 'Dialog' THEN 75.XXXX
    WHEN 'FOOD COURT' THEN 75.XXXX
    WHEN 'Grabit' THEN 75.XXXX
    WHEN 'Koko''ro' THEN 75.XXXX
    WHEN 'Let''s Go Live' THEN 75.XXXX
    WHEN 'Mini Meals' THEN 75.XXXX
    WHEN 'Munch Box' THEN 75.XXXX
    WHEN 'New York Pizzeria' THEN 75.XXXX
    WHEN 'Pizza Bakers' THEN 75.XXXX
    WHEN 'Punjabi Tadka' THEN 75.XXXX
    WHEN 'STARDOM Café & Lounge' THEN 75.XXXX
    WHEN 'Taste of India' THEN 75.XXXX
    WHEN 'The Kitchen & Curry' THEN 75.XXXX
    ELSE longitude
  END
WHERE name IN (
  'Amor', 'Banna''s Chowki', 'BG The Food Cart', 'CHATKARA', 'COOK HOUSE',
  'Dev Sweets & Snacks', 'Dialog', 'FOOD COURT', 'Grabit', 'Koko''ro',
  'Let''s Go Live', 'Mini Meals', 'Munch Box', 'New York Pizzeria',
  'Pizza Bakers', 'Punjabi Tadka', 'STARDOM Café & Lounge', 'Taste of India',
  'The Kitchen & Curry'
);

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
ORDER BY name;


