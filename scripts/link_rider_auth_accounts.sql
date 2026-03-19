-- =====================================================
-- LINK EXISTING AUTH ACCOUNTS TO RIDERS
-- =====================================================
-- Use this if you created auth accounts manually
-- and need to link them to delivery_riders
-- =====================================================

-- Step 1: Check which riders need linking
SELECT 
  'Riders Needing Auth Accounts' as info,
  dr.id as rider_id,
  dr.full_name,
  dr.email,
  dr.user_id,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ Needs linking'
    ELSE '✅ Already linked'
  END as status
FROM public.delivery_riders dr
WHERE dr.is_active = true
ORDER BY dr.created_at DESC;

-- Step 2: Check if auth users exist for rider emails
SELECT 
  'Auth Users Available' as info,
  au.email,
  au.id as auth_user_id,
  au.created_at as auth_created_at,
  dr.full_name as rider_name,
  dr.user_id as current_rider_user_id,
  CASE 
    WHEN dr.user_id IS NULL THEN '✅ Ready to link'
    WHEN dr.user_id = au.id THEN '✅ Already linked'
    ELSE '⚠️  Different user_id'
  END as link_status
FROM auth.users au
JOIN public.delivery_riders dr ON dr.email = au.email
WHERE dr.is_active = true
ORDER BY dr.created_at DESC;

-- Step 3: Link auth accounts to riders
-- Uncomment and replace AUTH_USER_ID with actual UUID from Step 2

/*
-- Link Rider 1
UPDATE public.delivery_riders
SET user_id = 'AUTH_USER_ID_HERE'  -- Replace with UUID from Step 2
WHERE email = 'rider1@mujfoodclub.in';

-- Link Rider 2
UPDATE public.delivery_riders
SET user_id = 'AUTH_USER_ID_HERE'  -- Replace with UUID from Step 2
WHERE email = 'rider2@mujfoodclub.in';
*/

-- Step 4: Verify linking
SELECT 
  'Verification' as info,
  dr.full_name,
  dr.email,
  dr.user_id,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Linked'
    ELSE '❌ Not linked'
  END as status,
  au.email as auth_email
FROM public.delivery_riders dr
LEFT JOIN auth.users au ON au.id = dr.user_id
WHERE dr.is_active = true
ORDER BY dr.created_at DESC;

