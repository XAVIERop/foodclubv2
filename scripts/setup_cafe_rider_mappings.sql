-- =====================================================
-- SETUP CAFE-RIDER MAPPINGS (Hardcoded Assignments)
-- =====================================================
-- Use this to assign specific cafes to specific riders
-- =====================================================

-- Example: Assign specific cafes to Rider 1
-- Uncomment and modify as needed:

/*
-- Assign Amor cafe to Rider 1 (priority 10 = high priority)
INSERT INTO public.cafe_rider_mappings (cafe_id, rider_id, priority, is_active)
SELECT 
  c.id,
  dr.id,
  10,
  true
FROM public.cafes c
CROSS JOIN public.delivery_riders dr
WHERE c.name = 'Amor'
  AND dr.email = 'rider1@mujfoodclub.in'
ON CONFLICT (cafe_id, rider_id) 
DO UPDATE SET priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;

-- Assign Banna's Chowki to Rider 1
INSERT INTO public.cafe_rider_mappings (cafe_id, rider_id, priority, is_active)
SELECT 
  c.id,
  dr.id,
  10,
  true
FROM public.cafes c
CROSS JOIN public.delivery_riders dr
WHERE c.name LIKE '%Banna%'
  AND dr.email = 'rider1@mujfoodclub.in'
ON CONFLICT (cafe_id, rider_id) 
DO UPDATE SET priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;

-- Assign BG Food Cart to Rider 2
INSERT INTO public.cafe_rider_mappings (cafe_id, rider_id, priority, is_active)
SELECT 
  c.id,
  dr.id,
  10,
  true
FROM public.cafes c
CROSS JOIN public.delivery_riders dr
WHERE c.name LIKE '%BG%'
  AND dr.email = 'rider2@mujfoodclub.in'
ON CONFLICT (cafe_id, rider_id) 
DO UPDATE SET priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;
*/

-- View current mappings
SELECT 
  'Current Cafe-Rider Mappings' as info,
  c.name as cafe_name,
  dr.full_name as rider_name,
  dr.email as rider_email,
  crm.priority,
  crm.is_active
FROM public.cafe_rider_mappings crm
JOIN public.cafes c ON crm.cafe_id = c.id
JOIN public.delivery_riders dr ON crm.rider_id = dr.id
ORDER BY c.name, crm.priority DESC;

-- View all off-campus cafes (for reference)
SELECT 
  'Off-Campus Cafes' as info,
  id,
  name,
  location_scope
FROM public.cafes
WHERE location_scope = 'off_campus'
  AND is_active = true
ORDER BY name;


