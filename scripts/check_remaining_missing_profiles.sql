-- CHECK: Are there any users still missing profiles?

-- 1. Count users without profiles
SELECT 
    'SUMMARY' as section,
    COUNT(*) as users_without_profiles,
    COUNT(CASE WHEN au.email IS NOT NULL AND au.email != '' THEN 1 END) as with_valid_email,
    COUNT(CASE WHEN au.email IS NULL OR au.email = '' THEN 1 END) as with_invalid_email
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- 2. List users without profiles (with valid emails - these are the problematic ones)
SELECT 
    'AFFECTED USERS (VALID EMAILS)' as section,
    au.id,
    au.email,
    au.created_at as user_created_at,
    au.confirmed_at,
    au.last_sign_in_at,
    au.raw_user_meta_data->>'full_name' as name_from_metadata,
    au.raw_user_meta_data->>'block' as block_from_metadata,
    au.raw_user_meta_data->>'phone' as phone_from_metadata
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND au.email IS NOT NULL
  AND au.email != ''
  AND TRIM(au.email) != ''
ORDER BY au.created_at DESC;

-- 3. List users without profiles (with invalid/NULL emails - these are expected to be skipped)
SELECT 
    'USERS WITH NULL/INVALID EMAILS (EXPECTED TO BE SKIPPED)' as section,
    au.id,
    au.email,
    au.created_at as user_created_at,
    CASE 
        WHEN au.email IS NULL THEN 'NULL email'
        WHEN au.email = '' THEN 'Empty email'
        ELSE 'Invalid email'
    END as email_status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND (au.email IS NULL OR au.email = '' OR TRIM(au.email) = '')
ORDER BY au.created_at DESC;

-- 4. Overall coverage statistics
SELECT 
    'COVERAGE STATISTICS' as section,
    COUNT(DISTINCT au.id) as total_auth_users,
    COUNT(DISTINCT p.id) as total_profiles,
    COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id) as missing_profiles,
    CASE 
        WHEN COUNT(DISTINCT au.id) > 0 
        THEN ROUND(COUNT(DISTINCT p.id)::numeric / COUNT(DISTINCT au.id)::numeric * 100, 2)
        ELSE 0
    END as coverage_percentage,
    CASE 
        WHEN COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id) = 0 THEN '✅ ALL USERS HAVE PROFILES!'
        ELSE '⚠️ ' || (COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id))::text || ' users still missing profiles'
    END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id;

-- 5. Check by date (recent signups should all have profiles)
SELECT 
    'MISSING PROFILES BY DATE' as section,
    DATE(au.created_at) as signup_date,
    COUNT(*) as users_created,
    COUNT(p.id) as profiles_created,
    COUNT(*) - COUNT(p.id) as missing_profiles
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE au.created_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(au.created_at)
HAVING COUNT(*) - COUNT(p.id) > 0  -- Only show dates with missing profiles
ORDER BY signup_date DESC;





