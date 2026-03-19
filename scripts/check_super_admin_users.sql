-- =====================================================
-- CHECK SUPER ADMIN USERS
-- =====================================================
-- This script lists all users with user_type = 'super_admin'
-- =====================================================

SELECT 
    id,
    email,
    full_name,
    user_type,
    phone,
    block,
    residency_scope,
    created_at,
    updated_at
FROM public.profiles
WHERE user_type = 'super_admin'
ORDER BY created_at DESC;

-- Summary count
SELECT 
    COUNT(*) as total_super_admins,
    user_type
FROM public.profiles
WHERE user_type = 'super_admin'
GROUP BY user_type;

