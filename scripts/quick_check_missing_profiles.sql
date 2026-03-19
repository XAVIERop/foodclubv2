-- QUICK CHECK: Are there any users still missing profiles?
-- This is a simple query to quickly see if the issue is resolved

SELECT 
    COUNT(*) as users_still_missing_profiles,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ ALL USERS HAVE PROFILES!'
        ELSE '⚠️ ' || COUNT(*)::text || ' users still need profiles'
    END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND au.email IS NOT NULL
  AND au.email != ''
  AND TRIM(au.email) != '';





