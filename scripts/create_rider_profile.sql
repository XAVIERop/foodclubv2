-- =====================================================
-- CREATE PROFILE FOR DELIVERY RIDERS
-- =====================================================
-- Creates profiles for riders if they don't exist
-- =====================================================

-- Step 1: Check current status
SELECT 
  'Current Status' as info,
  au.id as auth_user_id,
  au.email as auth_email,
  CASE 
    WHEN p.id IS NOT NULL THEN '✅ Profile exists'
    ELSE '❌ No profile'
  END as profile_status,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Linked to rider'
    ELSE '❌ Not linked to rider'
  END as rider_status
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
LEFT JOIN public.delivery_riders dr ON dr.user_id = au.id
WHERE au.email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in')
ORDER BY au.email;

-- Step 2: Create profiles for riders if they don't exist
-- Rider 1
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  user_type,
  phone,
  block,
  qr_code,
  loyalty_points,
  loyalty_tier,
  total_orders,
  total_spent,
  created_at,
  updated_at
)
SELECT 
  au.id,
  au.email,
  dr.full_name,
  'student' as user_type,  -- Default user_type
  dr.phone,
  'B1'::block_type as block,  -- Default block (can be changed)
  'RIDER_' || substr(au.id::text, 1, 8) as qr_code,
  0 as loyalty_points,
  'foodie' as loyalty_tier,  -- Will be cast automatically based on column type
  0 as total_orders,
  0.00 as total_spent,
  now() as created_at,
  now() as updated_at
FROM auth.users au
JOIN public.delivery_riders dr ON dr.email = au.email
WHERE au.email = 'rider1@mujfoodclub.in'
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = au.id
  )
ON CONFLICT (id) DO NOTHING;

-- Rider 2
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  user_type,
  phone,
  block,
  qr_code,
  loyalty_points,
  loyalty_tier,
  total_orders,
  total_spent,
  created_at,
  updated_at
)
SELECT 
  au.id,
  au.email,
  dr.full_name,
  'student' as user_type,  -- Default user_type
  dr.phone,
  'B1'::block_type as block,  -- Default block (can be changed)
  'RIDER_' || substr(au.id::text, 1, 8) as qr_code,
  0 as loyalty_points,
  'foodie' as loyalty_tier,  -- Will be cast automatically based on column type
  0 as total_orders,
  0.00 as total_spent,
  now() as created_at,
  now() as updated_at
FROM auth.users au
JOIN public.delivery_riders dr ON dr.email = au.email
WHERE au.email = 'rider2@mujfoodclub.in'
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = au.id
  )
ON CONFLICT (id) DO NOTHING;

-- Step 3: Verify profiles created
SELECT 
  '✅ Verification' as info,
  p.id,
  p.email,
  p.full_name,
  p.user_type,
  p.phone,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Linked to rider'
    ELSE '❌ Not linked'
  END as rider_link_status
FROM public.profiles p
LEFT JOIN public.delivery_riders dr ON dr.user_id = p.id
WHERE p.email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in')
ORDER BY p.email;

-- Step 4: Final check - everything should be linked
SELECT 
  '📊 Final Status' as summary,
  COUNT(*) FILTER (WHERE p.id IS NOT NULL) as profiles_created,
  COUNT(*) FILTER (WHERE dr.user_id IS NOT NULL) as riders_linked,
  CASE 
    WHEN COUNT(*) FILTER (WHERE p.id IS NOT NULL) = 2 
      AND COUNT(*) FILTER (WHERE dr.user_id IS NOT NULL) = 2
    THEN '✅ All set!'
    ELSE '⚠️  Some issues remain'
  END as overall_status
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
LEFT JOIN public.delivery_riders dr ON dr.user_id = au.id
WHERE au.email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in');

