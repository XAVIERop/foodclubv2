-- =====================================================
-- CREATE DELIVERY RIDER ACCOUNT
-- =====================================================
-- This script creates a delivery rider account
-- =====================================================

-- =====================================================
-- OPTION 1: Create rider with existing auth user
-- =====================================================
-- If you already have an auth user, use this:

/*
INSERT INTO public.delivery_riders (
  user_id,           -- UUID from auth.users table
  full_name,
  phone,
  email,
  vehicle_type,      -- 'bike', 'scooter', or 'bicycle'
  vehicle_number,    -- Optional
  license_number,    -- Optional
  status,            -- 'offline', 'available', or 'busy'
  current_latitude,  -- Optional: rider's current location
  current_longitude, -- Optional: rider's current location
  is_active
) VALUES (
  'USER_UUID_HERE',  -- Replace with actual UUID from auth.users
  'Rider Full Name',
  '+919876543210',
  'rider@example.com',
  'bike',
  'RJ14-AB-1234',    -- Optional
  'DL1234567890',    -- Optional
  'offline',         -- Start as offline
  NULL,              -- Will be updated when rider goes online
  NULL,              -- Will be updated when rider goes online
  true
);
*/

-- =====================================================
-- OPTION 2: Create auth user first, then rider
-- =====================================================
-- Step 1: Create auth user (run in Supabase Dashboard → Auth → Users)
-- Or use Supabase Admin API

-- Step 2: Get the user UUID and use Option 1 above

-- =====================================================
-- OPTION 3: Create rider without auth user (for testing)
-- =====================================================
-- Note: This creates a rider without auth user
-- For production, always link to auth.users

/*
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active
) VALUES (
  'Test Rider 1',
  '+919876543210',
  'rider1@test.com',
  'bike',
  'offline',
  true
);
*/

-- =====================================================
-- QUICK SETUP: Create 2 test riders
-- =====================================================
-- Uncomment and modify these to create 2 riders quickly:

/*
-- Rider 1
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active
) VALUES (
  'Rider 1',
  '+919876543210',
  'rider1@mujfoodclub.in',
  'bike',
  'offline',
  true
);

-- Rider 2
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active
) VALUES (
  'Rider 2',
  '+919876543211',
  'rider2@mujfoodclub.in',
  'scooter',
  'offline',
  true
);
*/

-- =====================================================
-- CHECK EXISTING RIDERS
-- =====================================================

SELECT 
  id,
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active,
  current_latitude,
  current_longitude,
  total_deliveries,
  total_earnings
FROM public.delivery_riders
ORDER BY created_at DESC;

-- =====================================================
-- UPDATE RIDER STATUS (to make them available)
-- =====================================================

-- To make a rider available (and set their location):
/*
UPDATE public.delivery_riders
SET 
  status = 'available',
  current_latitude = 26.8432,   -- Rider's current location
  current_longitude = 75.5659,  -- Rider's current location
  last_location_update = now()
WHERE id = 'RIDER_ID_HERE';
*/

-- =====================================================
-- VERIFY RIDERS
-- =====================================================

SELECT 
  'Rider Status' as info,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available,
  COUNT(*) FILTER (WHERE status = 'busy') as busy,
  COUNT(*) FILTER (WHERE status = 'offline') as offline,
  COUNT(*) FILTER (WHERE is_active = true) as active
FROM public.delivery_riders;

