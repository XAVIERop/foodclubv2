-- =====================================================
-- FIX RIDER 1 USER_ID
-- =====================================================
-- This links Rider 1 to their auth account
-- =====================================================

-- Step 1: Find Rider 1's auth user ID
SELECT 
  'Step 1: Find Auth User' as step,
  au.id as auth_user_id,
  au.email as auth_email,
  dr.id as rider_id,
  dr.full_name as rider_name,
  dr.user_id as current_rider_user_id
FROM auth.users au
LEFT JOIN public.delivery_riders dr ON dr.user_id = au.id
WHERE au.email = 'rider1@mujfoodclub.in';

-- Step 2: Update Rider 1's user_id (replace AUTH_USER_ID_HERE with the id from Step 1)
-- Uncomment and run after getting the auth_user_id:
/*
UPDATE public.delivery_riders
SET user_id = 'AUTH_USER_ID_HERE'
WHERE email = 'rider1@mujfoodclub.in'
  AND (user_id IS NULL OR user_id != 'AUTH_USER_ID_HERE');
*/

-- Step 3: Verify the link
SELECT 
  'Step 3: Verify Link' as step,
  dr.id as rider_id,
  dr.full_name,
  dr.email,
  dr.user_id,
  au.id as auth_user_id,
  au.email as auth_email,
  CASE 
    WHEN dr.user_id = au.id THEN '✅ Properly linked'
    WHEN dr.user_id IS NULL THEN '❌ user_id is NULL'
    ELSE '❌ Mismatch'
  END as status
FROM public.delivery_riders dr
LEFT JOIN auth.users au ON dr.user_id = au.id
WHERE dr.email = 'rider1@mujfoodclub.in';

