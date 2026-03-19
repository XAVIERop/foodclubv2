-- =====================================================
-- BULK ADD CAFE COORDINATES
-- =====================================================
-- This script provides templates to update all cafes
-- Get coordinates from Google Maps for each cafe
-- =====================================================

-- Current status
SELECT 
  '📊 Current Status' as info,
  COUNT(*) as total_cafes,
  COUNT(*) FILTER (WHERE latitude IS NOT NULL) as with_coords,
  COUNT(*) FILTER (WHERE latitude IS NULL) as needing_coords
FROM public.cafes
WHERE is_active = true;

-- =====================================================
-- BULK UPDATE TEMPLATE
-- =====================================================
-- Replace the coordinates below with actual values from Google Maps
-- =====================================================

-- Option 1: Update all cafes at once (if you have all coordinates)
/*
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
*/

-- =====================================================
-- INDIVIDUAL UPDATES (easier to do one at a time)
-- =====================================================

-- Template for each cafe (copy and modify):
/*
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name';
*/

-- Example updates (replace with actual coordinates):
/*
-- Amor
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Amor';

-- Banna's Chowki
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Banna''s Chowki';

-- BG The Food Cart
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'BG The Food Cart';

-- CHATKARA
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'CHATKARA';

-- COOK HOUSE
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'COOK HOUSE';

-- Dev Sweets & Snacks
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Dev Sweets & Snacks';

-- Dialog
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Dialog';

-- FOOD COURT
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'FOOD COURT';

-- Grabit
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Grabit';

-- Koko'ro
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Koko''ro';

-- Let's Go Live
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Let''s Go Live';

-- Mini Meals
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Mini Meals';

-- Munch Box
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Munch Box';

-- New York Pizzeria
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'New York Pizzeria';

-- Pizza Bakers
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Pizza Bakers';

-- Punjabi Tadka
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Punjabi Tadka';

-- STARDOM Café & Lounge
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'STARDOM Café & Lounge';

-- Taste of India
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'Taste of India';

-- The Kitchen & Curry
UPDATE public.cafes SET latitude = 26.XXXX, longitude = 75.XXXX WHERE name = 'The Kitchen & Curry';
*/

-- =====================================================
-- VERIFY AFTER UPDATING
-- =====================================================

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
ORDER BY 
  CASE WHEN latitude IS NULL THEN 1 ELSE 0 END,
  name;


