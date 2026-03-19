-- VERIFY: How many profiles were created by the fix

-- 1. Count profiles created in the last 10 minutes for users who existed before
-- (These are the ones we just fixed)
SELECT 
    'PROFILES FIXED (RECENTLY CREATED)' as section,
    COUNT(*) as profiles_created,
    COUNT(DISTINCT p.user_type) as different_user_types,
    COUNT(CASE WHEN p.user_type = 'student' THEN 1 END) as students,
    COUNT(CASE WHEN p.user_type != 'student' THEN 1 END) as non_students
FROM public.profiles p
INNER JOIN auth.users au ON p.id = au.id
WHERE p.created_at >= NOW() - INTERVAL '10 minutes'
  AND au.created_at < NOW() - INTERVAL '10 minutes';  -- User existed before profile was created

-- 2. Show sample of recently fixed profiles
SELECT 
    'SAMPLE OF FIXED PROFILES' as section,
    p.email,
    p.full_name,
    p.user_type,
    p.block,
    au.created_at as user_created_at,
    p.created_at as profile_created_at,
    EXTRACT(EPOCH FROM (p.created_at - au.created_at)) / 86400 as days_delayed
FROM public.profiles p
INNER JOIN auth.users au ON p.id = au.id
WHERE p.created_at >= NOW() - INTERVAL '10 minutes'
  AND au.created_at < NOW() - INTERVAL '10 minutes'
ORDER BY p.created_at DESC
LIMIT 10;

-- 3. Check remaining users without profiles
SELECT 
    'REMAINING MISSING PROFILES' as section,
    COUNT(*) as count,
    COUNT(CASE WHEN au.email IS NOT NULL THEN 1 END) as with_valid_email,
    COUNT(CASE WHEN au.email IS NULL OR au.email = '' THEN 1 END) as with_invalid_email
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- 4. Overall statistics
SELECT 
    'OVERALL STATISTICS' as section,
    COUNT(DISTINCT au.id) as total_auth_users,
    COUNT(DISTINCT p.id) as total_profiles,
    COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id) as still_missing,
    ROUND(COUNT(DISTINCT p.id)::numeric / COUNT(DISTINCT au.id)::numeric * 100, 2) as coverage_percentage
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id;





