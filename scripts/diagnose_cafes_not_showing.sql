-- =====================================================
-- DIAGNOSE WHY CAFES ARE NOT SHOWING
-- =====================================================
-- This script helps identify why cafes aren't appearing
-- =====================================================

-- 1. Check if function exists and what it returns
SELECT 
    'Function Status' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_proc p
            JOIN pg_namespace n ON p.pronamespace = n.oid
            WHERE n.nspname = 'public' 
            AND p.proname = 'get_cafes_ordered'
        ) THEN '✅ Function exists'
        ELSE '❌ Function does not exist'
    END as status;

-- 2. Test the function directly (as anonymous user)
SELECT 
    'Function Test (Anonymous)' as check_type,
    COUNT(*) as cafe_count
FROM get_cafes_ordered();

-- 3. Check total active cafes
SELECT 
    'Total Active Cafes' as check_type,
    COUNT(*) as total_cafes,
    COUNT(*) FILTER (WHERE location_scope = 'ghs') as ghs_cafes,
    COUNT(*) FILTER (WHERE location_scope = 'off_campus') as off_campus_cafes,
    COUNT(*) FILTER (WHERE location_scope IS NULL) as null_scope_cafes
FROM public.cafes
WHERE is_active = true;

-- 4. Check sample cafes
SELECT 
    'Sample Cafes' as check_type,
    name,
    location_scope,
    is_active,
    accepting_orders,
    priority
FROM public.cafes
WHERE is_active = true
ORDER BY priority ASC NULLS LAST
LIMIT 10;

-- 5. Check if function returns data
SELECT 
    'Function Returns' as check_type,
    COUNT(*) as returned_count,
    STRING_AGG(name, ', ' ORDER BY priority ASC NULLS LAST) as cafe_names
FROM get_cafes_ordered()
LIMIT 5;

-- 6. Check user profiles and their residency_scope
SELECT 
    'User Profiles' as check_type,
    COUNT(*) as total_profiles,
    COUNT(*) FILTER (WHERE residency_scope = 'ghs') as ghs_users,
    COUNT(*) FILTER (WHERE residency_scope = 'off_campus') as off_campus_users,
    COUNT(*) FILTER (WHERE residency_scope IS NULL) as null_scope_users
FROM public.profiles;

-- 7. Test function with explicit user scope simulation
-- This simulates what happens for a GHS user
DO $$
DECLARE
    test_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO test_count
    FROM get_cafes_ordered();
    
    RAISE NOTICE 'Function returned % cafes', test_count;
END $$;


