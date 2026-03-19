-- =====================================================
-- VERIFY PIZZA PICASSO CAFE ACCOUNT SETUP
-- =====================================================
-- This query verifies that Pizza Picasso cafe and owner account
-- are correctly set up and linked
-- =====================================================

-- 1. Verify Pizza Picasso Cafe exists
SELECT '=== PIZZA PICASSO CAFE ===' as check_type;
SELECT 
    id as cafe_id,
    name as cafe_name,
    slug,
    location_scope,
    phone,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    is_active,
    created_at
FROM public.cafes 
WHERE LOWER(name) LIKE '%pizza%picasso%' 
   OR slug = 'pizzapicasso'
   OR slug LIKE '%pizza%picasso%';

-- 2. Verify Auth User exists
SELECT '=== AUTH USER ===' as check_type;
SELECT 
    id as auth_user_id,
    email,
    email_confirmed_at,
    created_at,
    last_sign_in_at
FROM auth.users
WHERE email = 'pizzapicasso.owner@mujfoodclub.in';

-- 3. Verify Profile exists and is linked to auth user
SELECT '=== PROFILE ===' as check_type;
SELECT 
    p.id as profile_id,
    p.email,
    p.full_name,
    p.phone,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    p.block,
    p.residency_scope,
    p.created_at,
    -- Check if profile.id matches auth.users.id
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users au WHERE au.id = p.id) 
        THEN '✅ Linked to auth user'
        ELSE '❌ NOT linked to auth user'
    END as auth_link_status
FROM public.profiles p
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in';

-- 4. Verify Cafe Staff entry (MOST IMPORTANT - this is what POS dashboard uses)
SELECT '=== CAFE STAFF ENTRY ===' as check_type;
SELECT 
    cs.id as staff_entry_id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    cs.created_at,
    cs.updated_at,
    p.email as owner_email,
    p.full_name as owner_name,
    c.name as cafe_name,
    c.slug as cafe_slug,
    -- Verify the cafe_id matches Pizza Picasso
    CASE 
        WHEN LOWER(c.name) LIKE '%pizza%picasso%' OR c.slug = 'pizzapicasso'
        THEN '✅ Correct cafe'
        ELSE '❌ Wrong cafe'
    END as cafe_match_status
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in';

-- 5. Complete Setup Verification Summary
SELECT '=== COMPLETE SETUP VERIFICATION ===' as check_type;
SELECT 
    -- Auth User Check
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'pizzapicasso.owner@mujfoodclub.in')
        THEN '✅ Auth user exists'
        ELSE '❌ Auth user missing'
    END as auth_user_status,
    
    -- Profile Check
    CASE 
        WHEN EXISTS (SELECT 1 FROM public.profiles WHERE email = 'pizzapicasso.owner@mujfoodclub.in')
        THEN '✅ Profile exists'
        ELSE '❌ Profile missing'
    END as profile_status,
    
    -- Profile-Auth Link Check
    CASE 
        WHEN EXISTS (
            SELECT 1 
            FROM public.profiles p
            JOIN auth.users au ON p.id = au.id
            WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in'
        )
        THEN '✅ Profile linked to auth user'
        ELSE '❌ Profile NOT linked to auth user'
    END as profile_auth_link_status,
    
    -- Cafe Exists Check
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.cafes 
            WHERE LOWER(name) LIKE '%pizza%picasso%' OR slug = 'pizzapicasso'
        )
        THEN '✅ Pizza Picasso cafe exists'
        ELSE '❌ Pizza Picasso cafe missing'
    END as cafe_exists_status,
    
    -- Cafe Staff Entry Check (CRITICAL for POS dashboard)
    CASE 
        WHEN EXISTS (
            SELECT 1 
            FROM public.cafe_staff cs
            JOIN public.profiles p ON cs.user_id = p.id
            JOIN public.cafes c ON cs.cafe_id = c.id
            WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in'
              AND cs.is_active = true
              AND (LOWER(c.name) LIKE '%pizza%picasso%' OR c.slug = 'pizzapicasso')
        )
        THEN '✅ Cafe staff entry exists and is correct'
        ELSE '❌ Cafe staff entry missing or incorrect'
    END as cafe_staff_status,
    
    -- User Type Check
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE email = 'pizzapicasso.owner@mujfoodclub.in' 
              AND user_type = 'cafe_owner'
        )
        THEN '✅ User type is cafe_owner'
        ELSE '❌ User type is NOT cafe_owner'
    END as user_type_status;

-- 6. What POS Dashboard Will See (Simulation)
SELECT '=== POS DASHBOARD SIMULATION ===' as check_type;
SELECT 
    p.email,
    p.user_type,
    -- What cafe_staff table returns (primary source)
    COALESCE(
        (SELECT c.name 
         FROM public.cafe_staff cs 
         JOIN public.cafes c ON cs.cafe_id = c.id 
         WHERE cs.user_id = p.id 
           AND cs.is_active = true 
         LIMIT 1),
        '❌ NOT FOUND IN CAFE_STAFF'
    ) as cafe_from_staff_table,
    -- What profile.cafe_id returns (fallback for owners)
    COALESCE(
        (SELECT c2.name 
         FROM public.cafes c2 
         WHERE c2.id = p.cafe_id),
        '❌ NO PROFILE.CAFE_ID'
    ) as cafe_from_profile,
    -- Final cafe that will be shown (matches our code logic)
    COALESCE(
        (SELECT c.name 
         FROM public.cafe_staff cs 
         JOIN public.cafes c ON cs.cafe_id = c.id 
         WHERE cs.user_id = p.id 
           AND cs.is_active = true 
         LIMIT 1),
        CASE 
            WHEN p.user_type = 'cafe_owner' AND p.cafe_id IS NOT NULL 
            THEN (SELECT c2.name FROM public.cafes c2 WHERE c2.id = p.cafe_id)
            ELSE '❌ NO CAFE FOUND - WILL SHOW ERROR'
        END
    ) as final_cafe_access,
    -- Expected result
    CASE 
        WHEN EXISTS (
            SELECT 1 
            FROM public.cafe_staff cs 
            JOIN public.cafes c ON cs.cafe_id = c.id 
            WHERE cs.user_id = p.id 
              AND cs.is_active = true 
              AND (LOWER(c.name) LIKE '%pizza%picasso%' OR c.slug = 'pizzapicasso')
        )
        THEN '✅ Will see Pizza Picasso dashboard'
        ELSE '❌ Will NOT see Pizza Picasso dashboard'
    END as expected_result
FROM public.profiles p
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in';

-- 7. Check for any duplicate or incorrect assignments
SELECT '=== DUPLICATE/INCORRECT ASSIGNMENTS CHECK ===' as check_type;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    p.email,
    c.name as cafe_name,
    CASE 
        WHEN LOWER(c.name) LIKE '%pizza%picasso%' OR c.slug = 'pizzapicasso'
        THEN '✅ Correct'
        ELSE '❌ Incorrect - assigned to wrong cafe'
    END as assignment_status
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in'
ORDER BY cs.is_active DESC, cs.created_at DESC;

