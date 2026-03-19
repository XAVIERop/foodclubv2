-- =====================================================
-- DIAGNOSE PIZZA PICASSO LOGIN ISSUE
-- =====================================================
-- This helps identify which account might be logged in
-- and why Pizza Picasso owner sees Chatkara
-- =====================================================

-- 1. Check all Pizza Picasso related accounts
SELECT '=== ALL PIZZA PICASSO ACCOUNTS ===' as status;
SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c1.name as profile_cafe_name,
    cs.cafe_id as staff_cafe_id,
    c2.name as staff_cafe_name,
    cs.role,
    cs.is_active
FROM public.profiles p
LEFT JOIN public.cafes c1 ON p.cafe_id = c1.id
LEFT JOIN public.cafe_staff cs ON cs.user_id = p.id AND cs.is_active = true
LEFT JOIN public.cafes c2 ON cs.cafe_id = c2.id
WHERE p.email LIKE '%pizza%picasso%'
   OR p.email LIKE '%pizzapicasso%'
   OR p.full_name ILIKE '%pizza%picasso%'
   OR p.full_name ILIKE '%picasso%'
ORDER BY p.email;

-- 2. Check all Chatkara related accounts
SELECT '=== ALL CHATKARA ACCOUNTS ===' as status;
SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c1.name as profile_cafe_name,
    cs.cafe_id as staff_cafe_id,
    c2.name as staff_cafe_name,
    cs.role,
    cs.is_active
FROM public.profiles p
LEFT JOIN public.cafes c1 ON p.cafe_id = c1.id
LEFT JOIN public.cafe_staff cs ON cs.user_id = p.id AND cs.is_active = true
LEFT JOIN public.cafes c2 ON cs.cafe_id = c2.id
WHERE p.email LIKE '%chatkara%'
   OR p.full_name ILIKE '%chatkara%'
ORDER BY p.email;

-- 3. Check if Pizza Picasso owner has multiple cafe_staff entries
SELECT '=== PIZZA PICASSO OWNER ALL CAFE_STAFF ENTRIES ===' as status;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    c.name as cafe_name,
    p.email
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in'
ORDER BY cs.is_active DESC, cs.created_at DESC;

-- 4. Check if any account has both Pizza Picasso and Chatkara assignments
SELECT '=== ACCOUNTS WITH MULTIPLE CAFE ASSIGNMENTS ===' as status;
SELECT 
    p.email,
    p.full_name,
    COUNT(DISTINCT cs.cafe_id) as cafe_count,
    STRING_AGG(DISTINCT c.name, ', ') as cafe_names
FROM public.profiles p
JOIN public.cafe_staff cs ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email IN ('pizzapicasso.owner@mujfoodclub.in', 'chatkara.owner@mujfoodclub.in')
  AND cs.is_active = true
GROUP BY p.email, p.full_name
HAVING COUNT(DISTINCT cs.cafe_id) > 1;

-- 5. Check auth.users to see which accounts exist
SELECT '=== AUTH USERS FOR PIZZA PICASSO AND CHATKARA ===' as status;
SELECT 
    au.id as auth_user_id,
    au.email,
    au.email_confirmed_at,
    au.created_at,
    p.id as profile_id,
    p.full_name,
    p.user_type
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE au.email IN (
    'pizzapicasso.owner@mujfoodclub.in',
    'chatkara.owner@mujfoodclub.in',
    'pizzapicasso.owner@muj.manipal.edu',
    'chatkara.owner@muj.manipal.edu'
)
ORDER BY au.email;

