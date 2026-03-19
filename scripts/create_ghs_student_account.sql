-- Create GHS Student Account
-- Email: nitisha.23fe10cds00213@muj.manipal.edu
-- Phone: 9818868175

-- IMPORTANT: This query assumes the auth.users entry already exists
-- If the user doesn't exist in auth.users, you need to create it first via Supabase Dashboard
-- or use the Supabase Admin API

-- Step 1: Check if user exists in auth.users
-- Run this first to get the user ID
SELECT 
  id,
  email,
  created_at
FROM auth.users
WHERE email = 'nitisha.23fe10cds00213@muj.manipal.edu';

-- Step 2: If user exists, create/update the profile
-- Replace 'USER_ID_HERE' with the actual UUID from Step 1
-- If user doesn't exist, you'll need to create the auth user first via Supabase Dashboard

DO $$
DECLARE
  v_user_id UUID;
  v_email TEXT := 'nitisha.23fe10cds00213@muj.manipal.edu';
  v_phone TEXT := '9818868175';
  v_full_name TEXT := 'Nitisha'; -- Extracted from email, can be changed
  v_block block_type := 'B1'; -- Default block, change if needed
  v_qr_code TEXT;
BEGIN
  -- Get user ID from auth.users
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = v_email;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found in auth.users. Please create the user first via Supabase Dashboard (Authentication > Users > Add User) or use Supabase Admin API.';
  END IF;
  
  -- Generate QR code
  v_qr_code := 'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(v_user_id::text, 1, 8);
  
  -- Insert or update profile
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    block,
    residency_scope,
    user_type,
    qr_code,
    loyalty_points,
    loyalty_tier,
    total_orders,
    total_spent,
    student_id,
    created_at,
    updated_at
  )
  VALUES (
    v_user_id,
    v_email,
    v_full_name,
    v_phone,
    v_block,
    'ghs'::residency_scope, -- GHS student
    'student',
    v_qr_code,
    0,
    'foodie'::loyalty_tier,
    0,
    0.00,
    '23fe10cds00213', -- Extracted from email
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    block = EXCLUDED.block,
    residency_scope = EXCLUDED.residency_scope,
    user_type = EXCLUDED.user_type,
    qr_code = EXCLUDED.qr_code,
    student_id = EXCLUDED.student_id,
    updated_at = NOW();
  
  RAISE NOTICE 'Profile created/updated successfully for user: %', v_email;
END $$;

-- Step 3: Verify the profile was created
SELECT 
  id,
  email,
  full_name,
  phone,
  block,
  residency_scope,
  user_type,
  student_id,
  qr_code,
  created_at
FROM public.profiles
WHERE email = 'nitisha.23fe10cds00213@muj.manipal.edu';





