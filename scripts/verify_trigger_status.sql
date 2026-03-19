-- VERIFY: Check if the profile creation trigger is working
-- Run this after fixing missing profiles to ensure future users get profiles

-- 1. Check trigger exists
SELECT 
    'Trigger Status' as check_type,
    trigger_name,
    event_manipulation as event,
    action_timing as timing,
    event_object_schema || '.' || event_object_table as table_name
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- 2. Check function exists
SELECT 
    'Function Status' as check_type,
    proname as function_name,
    proargtypes::regtype[] as arguments,
    prorettype::regtype as return_type
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 3. Check function security settings
SELECT 
    'Function Security' as check_type,
    proname as function_name,
    prosecdef as security_definer,
    proconfig as config
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 4. Test recent user/profile correlation (last 7 days)
SELECT 
    DATE(au.created_at) as signup_date,
    COUNT(DISTINCT au.id) as users_created,
    COUNT(DISTINCT p.id) as profiles_created,
    CASE 
        WHEN COUNT(DISTINCT au.id) = COUNT(DISTINCT p.id) THEN '✅ All users have profiles'
        ELSE '❌ ' || (COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id)) || ' users missing profiles'
    END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE au.created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(au.created_at)
ORDER BY signup_date DESC;

-- 5. Check RLS policies on profiles table (might block trigger)
SELECT 
    'RLS Policy' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd as command
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY policyname;





