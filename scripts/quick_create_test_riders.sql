-- =====================================================
-- QUICK CREATE 2 TEST DELIVERY RIDERS
-- =====================================================
-- Creates 2 test riders for testing auto-assignment
-- =====================================================

-- Check existing riders first
SELECT 
  'Existing Riders' as info,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available,
  COUNT(*) FILTER (WHERE is_active = true) as active
FROM public.delivery_riders;

-- Create Rider 1
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active,
  current_latitude,
  current_longitude,
  last_location_update
) VALUES (
  'Rider 1',
  '+919876543210',
  'rider1@mujfoodclub.in',
  'bike',
  'available',  -- Start as available
  true,
  26.8432,  -- Near MUJ (update with actual location)
  75.5659,  -- Near MUJ (update with actual location)
  now()
)
ON CONFLICT (phone) DO UPDATE
SET 
  status = 'available',
  current_latitude = 26.8432,
  current_longitude = 75.5659,
  last_location_update = now(),
  is_active = true;

-- Create Rider 2
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active,
  current_latitude,
  current_longitude,
  last_location_update
) VALUES (
  'Rider 2',
  '+919876543211',
  'rider2@mujfoodclub.in',
  'scooter',
  'available',  -- Start as available
  true,
  26.8440,  -- Near MUJ (update with actual location)
  75.5660,  -- Near MUJ (update with actual location)
  now()
)
ON CONFLICT (phone) DO UPDATE
SET 
  status = 'available',
  current_latitude = 26.8440,
  current_longitude = 75.5660,
  last_location_update = now(),
  is_active = true;

-- Verify riders created
SELECT 
  'Riders Created' as info,
  id,
  full_name,
  phone,
  vehicle_type,
  status,
  current_latitude,
  current_longitude,
  is_active
FROM public.delivery_riders
ORDER BY created_at DESC
LIMIT 2;

-- Summary
SELECT 
  '✅ Test Riders Ready!' as status,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available_riders
FROM public.delivery_riders
WHERE is_active = true;

