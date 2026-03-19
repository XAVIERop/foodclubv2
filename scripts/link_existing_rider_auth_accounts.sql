-- =====================================================
-- LINK EXISTING AUTH ACCOUNTS TO RIDERS
-- =====================================================
-- Auth accounts already exist for .in emails
-- This script updates rider emails and links them
-- =====================================================

-- Step 1: Update rider emails from .com to .in
UPDATE public.delivery_riders
SET email = 'rider1@mujfoodclub.in'
WHERE email = 'rider1@mujfoodclub.com';

UPDATE public.delivery_riders
SET email = 'rider2@mujfoodclub.in'
WHERE email = 'rider2@mujfoodclub.com';

-- Step 2: Link auth accounts to riders using the UIDs from Supabase Dashboard
-- Rider 1 UID: 5b51b773-15d1-4420-b4c7-ca48f592324d
UPDATE public.delivery_riders
SET user_id = '5b51b773-15d1-4420-b4c7-ca48f592324d'::uuid
WHERE email = 'rider1@mujfoodclub.in';

-- Rider 2 UID: 7257cff9-5d8d-4d2c-ac5a-fe7cc611bd54
UPDATE public.delivery_riders
SET user_id = '7257cff9-5d8d-4d2c-ac5a-fe7cc611bd54'::uuid
WHERE email = 'rider2@mujfoodclub.in';

-- Step 3: Verify the linking
SELECT 
  '✅ Verification' as info,
  dr.full_name,
  dr.email,
  dr.user_id,
  au.email as auth_email,
  au.id as auth_user_id,
  CASE 
    WHEN dr.user_id IS NOT NULL AND dr.user_id = au.id THEN '✅ Linked'
    WHEN dr.user_id IS NULL THEN '❌ Not linked'
    ELSE '⚠️  Mismatch'
  END as status
FROM public.delivery_riders dr
LEFT JOIN auth.users au ON au.id = dr.user_id
WHERE dr.email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in')
ORDER BY dr.full_name;

-- Step 4: Final check
SELECT 
  '📊 Final Status' as summary,
  COUNT(*) FILTER (WHERE dr.user_id IS NOT NULL) as linked_riders,
  COUNT(*) FILTER (WHERE dr.user_id IS NULL) as unlinked_riders,
  CASE 
    WHEN COUNT(*) FILTER (WHERE dr.user_id IS NOT NULL) = COUNT(*) THEN '✅ All linked!'
    ELSE '❌ Some riders need linking'
  END as overall_status
FROM public.delivery_riders dr
WHERE dr.email IN ('rider1@mujfoodclub.in', 'rider2@mujfoodclub.in')
  AND dr.is_active = true;


