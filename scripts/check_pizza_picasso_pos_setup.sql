-- =====================================================
-- CHECK PIZZA PICASSO POS DASHBOARD SETUP
-- =====================================================
-- This query verifies if Pizza Picasso owner is correctly
-- linked to Pizza Picasso cafe for POS dashboard access
-- =====================================================

-- 1. Check if Pizza Picasso cafe exists
SELECT '=== PIZZA PICASSO CAFE ===' as check_type;
SELECT 
    id as cafe_id,
    name as cafe_name,
    slug,
    is_active,
    accepting_orders
FROM public.cafes 
WHERE LOWER(name) LIKE '%pizza%picasso%' 
   OR slug = 'pizzapicasso'
   OR slug LIKE '%pizza%picasso%';

-- 2. Check Pizza Picasso cafe_staff entries
SELECT '=== PIZZA PICASSO CAFE STAFF ===' as check_type;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    cs.created_at,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c.name as cafe_name
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE LOWER(c.name) LIKE '%pizza%picasso%' 
   OR c.slug = 'pizzapicasso'
   OR c.slug LIKE '%pizza%picasso%'
ORDER BY cs.role DESC, cs.created_at DESC;

-- 3. Check all profiles that might be Pizza Picasso owner
SELECT '=== POTENTIAL PIZZA PICASSO OWNERS ===' as check_type;
SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    cs.cafe_id as staff_cafe_id,
    cs.role,
    cs.is_active,
    c.name as cafe_name
FROM public.profiles p
LEFT JOIN public.cafe_staff cs ON cs.user_id = p.id AND cs.is_active = true
LEFT JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email LIKE '%pizza%picasso%'
   OR p.email LIKE '%pizzapicasso%'
   OR p.full_name ILIKE '%pizza%picasso%'
   OR p.full_name ILIKE '%picasso%'
ORDER BY p.email;

-- 4. Check if any user has Pizza Picasso in their profile cafe_id
SELECT '=== USERS WITH PIZZA PICASSO IN PROFILE.CAFE_ID ===' as check_type;
SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c.name as cafe_name
FROM public.profiles p
JOIN public.cafes c ON p.cafe_id = c.id
WHERE LOWER(c.name) LIKE '%pizza%picasso%' 
   OR c.slug = 'pizzapicasso'
   OR c.slug LIKE '%pizza%picasso%';

-- 5. Summary: What cafe would each potential owner see?
SELECT '=== POS DASHBOARD ACCESS SUMMARY ===' as check_type;
SELECT 
    p.email,
    p.full_name,
    p.user_type,
    -- Cafe from cafe_staff (primary source)
    COALESCE(
        (SELECT c.name 
         FROM public.cafe_staff cs2 
         JOIN public.cafes c ON cs2.cafe_id = c.id 
         WHERE cs2.user_id = p.id AND cs2.is_active = true 
         LIMIT 1),
        '❌ NOT IN CAFE_STAFF'
    ) as cafe_from_staff_table,
    -- Cafe from profile.cafe_id (fallback for owners)
    COALESCE(
        (SELECT c2.name 
         FROM public.cafes c2 
         WHERE c2.id = p.cafe_id),
        '❌ NO PROFILE.CAFE_ID'
    ) as cafe_from_profile,
    -- Final cafe they would see
    COALESCE(
        (SELECT c.name 
         FROM public.cafe_staff cs2 
         JOIN public.cafes c ON cs2.cafe_id = c.id 
         WHERE cs2.user_id = p.id AND cs2.is_active = true 
         LIMIT 1),
        CASE 
            WHEN p.user_type = 'cafe_owner' AND p.cafe_id IS NOT NULL 
            THEN (SELECT c2.name FROM public.cafes c2 WHERE c2.id = p.cafe_id)
            ELSE '❌ NO CAFE FOUND'
        END
    ) as final_cafe_access
FROM public.profiles p
WHERE p.email LIKE '%pizza%picasso%'
   OR p.email LIKE '%pizzapicasso%'
   OR p.full_name ILIKE '%pizza%picasso%'
   OR p.full_name ILIKE '%picasso%'
   OR p.user_type IN ('cafe_owner', 'cafe_staff')
ORDER BY p.email;

