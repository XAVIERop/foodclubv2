-- DIAGNOSE: Find users without profiles
-- This script identifies auth.users who don't have corresponding profiles

-- 1. Find all auth.users without profiles
SELECT 
    au.id as auth_user_id,
    au.email,
    au.created_at as auth_created_at,
    au.confirmed_at,
    au.last_sign_in_at,
    au.raw_user_meta_data->>'full_name' as metadata_name,
    au.raw_user_meta_data->>'block' as metadata_block,
    au.raw_user_meta_data->>'phone' as metadata_phone,
    CASE 
        WHEN p.id IS NULL THEN '❌ MISSING PROFILE'
        ELSE '✅ Profile exists'
    END as profile_status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
ORDER BY au.created_at DESC;

-- 2. Count missing profiles
SELECT 
    COUNT(*) as total_users_without_profiles,
    COUNT(CASE WHEN au.confirmed_at IS NOT NULL THEN 1 END) as confirmed_users_without_profiles,
    COUNT(CASE WHEN au.confirmed_at IS NULL THEN 1 END) as unconfirmed_users_without_profiles,
    MIN(au.created_at) as oldest_missing_profile,
    MAX(au.created_at) as newest_missing_profile
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- 3. Check if trigger exists and is active
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    event_object_table,
    action_statement,
    action_orientation
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created'
   OR event_object_table = 'users';

-- 4. Check if handle_new_user function exists
SELECT 
    proname as function_name,
    prorettype::regtype as return_type,
    prosrc as function_source
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 5. Get date range of affected users (to correlate with Supabase payment issues)
SELECT 
    DATE(au.created_at) as signup_date,
    COUNT(*) as users_created,
    COUNT(p.id) as profiles_created,
    COUNT(*) - COUNT(p.id) as missing_profiles
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE au.created_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(au.created_at)
ORDER BY signup_date DESC;





