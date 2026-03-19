-- =====================================================
-- FIX CHATKARA OWNER MULTIPLE CAFE ASSIGNMENTS
-- =====================================================
-- Chatkara owner is incorrectly assigned to many cafes
-- This script identifies and fixes incorrect assignments
-- =====================================================

-- 1. Show ALL cafe_staff entries for Chatkara owner
SELECT '=== ALL CAFE_STAFF ENTRIES FOR CHATKARA OWNER ===' as check_type;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    c.name as cafe_name,
    c.slug,
    c.location_scope,
    c.is_active as cafe_is_active,
    p.email,
    CASE 
        WHEN c.name = 'CHATKARA' OR c.slug = 'chatkara'
        THEN '✅ CORRECT - This is Chatkara'
        ELSE '❌ INCORRECT - Should only be assigned to CHATKARA'
    END as assignment_status
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in'
ORDER BY 
    CASE WHEN c.name = 'CHATKARA' THEN 0 ELSE 1 END,
    c.name;

-- 2. Get Chatkara cafe ID
SELECT '=== CHATKARA CAFE ID ===' as check_type;
SELECT 
    id as chatkara_cafe_id,
    name,
    slug
FROM public.cafes
WHERE LOWER(name) LIKE '%chatkara%' 
   OR slug = 'chatkara'
LIMIT 1;

-- 3. Get Chatkara owner user ID
SELECT '=== CHATKARA OWNER USER ID ===' as check_type;
SELECT 
    id as chatkara_owner_user_id,
    email,
    full_name
FROM public.profiles
WHERE email = 'chatkara.owner@mujfoodclub.in'
LIMIT 1;

-- 4. Remove incorrect assignments (keep only CHATKARA)
DO $$
DECLARE
    chatkara_cafe_id UUID;
    chatkara_owner_user_id UUID;
    removed_count INTEGER := 0;
BEGIN
    -- Get Chatkara cafe ID
    SELECT id INTO chatkara_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%chatkara%' 
       OR slug = 'chatkara'
    LIMIT 1;
    
    IF chatkara_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara cafe not found!';
    END IF;
    
    RAISE NOTICE 'Found Chatkara cafe ID: %', chatkara_cafe_id;
    
    -- Get Chatkara owner user ID
    SELECT id INTO chatkara_owner_user_id
    FROM public.profiles
    WHERE email = 'chatkara.owner@mujfoodclub.in'
    LIMIT 1;
    
    IF chatkara_owner_user_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara owner profile not found!';
    END IF;
    
    RAISE NOTICE 'Found Chatkara owner user ID: %', chatkara_owner_user_id;
    
    -- Remove all incorrect assignments (keep only CHATKARA)
    DELETE FROM public.cafe_staff
    WHERE user_id = chatkara_owner_user_id
      AND cafe_id != chatkara_cafe_id;
    
    GET DIAGNOSTICS removed_count = ROW_COUNT;
    
    RAISE NOTICE 'Removed % incorrect cafe assignments', removed_count;
    
    -- Ensure Chatkara assignment exists and is correct
    INSERT INTO public.cafe_staff (
        cafe_id,
        user_id,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        chatkara_cafe_id,
        chatkara_owner_user_id,
        'owner',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (cafe_id, user_id)
    DO UPDATE SET
        role = 'owner',
        is_active = true,
        updated_at = NOW();
    
    RAISE NOTICE '✅ Chatkara owner assignment fixed!';
    RAISE NOTICE 'Chatkara owner is now ONLY assigned to CHATKARA cafe';
    
END $$;

-- 5. Verify the fix
SELECT '=== VERIFIED CHATKARA OWNER ASSIGNMENTS (SHOULD BE ONLY CHATKARA) ===' as check_type;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    c.name as cafe_name,
    c.slug,
    p.email,
    CASE 
        WHEN c.name = 'CHATKARA' OR c.slug = 'chatkara'
        THEN '✅ CORRECT'
        ELSE '❌ STILL INCORRECT'
    END as status
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in'
ORDER BY c.name;

-- 6. Summary of cafes that lost Chatkara owner (they need proper owners)
SELECT '=== CAFES THAT LOST CHATKARA OWNER (NEED PROPER OWNERS) ===' as check_type;
SELECT 
    c.id as cafe_id,
    c.name as cafe_name,
    c.slug,
    c.location_scope,
    c.is_active,
    COUNT(DISTINCT cs.user_id) FILTER (WHERE cs.role = 'owner' AND cs.is_active = true) as current_owner_count,
    STRING_AGG(DISTINCT p.email, ', ') FILTER (WHERE cs.role = 'owner' AND cs.is_active = true) as current_owner_emails
FROM public.cafes c
LEFT JOIN public.cafe_staff cs ON cs.cafe_id = c.id AND cs.role = 'owner' AND cs.is_active = true
LEFT JOIN public.profiles p ON cs.user_id = p.id
WHERE c.name IN (
    'China Town',
    'COOK HOUSE',
    'Dev Sweets & Snacks',
    'FOOD COURT',
    'ITALIAN OVEN',
    'Let''s Go Live',
    'Mini Meals',
    'Punjabi Tadka',
    'Soya Chaap Corner',
    'STARDOM Café & Lounge',
    'Tea Tradition',
    'The Crazy Chef',
    'The Kitchen & Curry',
    'Waffle Fit N Fresh',
    'ZAIKA',
    'ZERO DEGREE CAFE'
)
GROUP BY c.id, c.name, c.slug, c.location_scope, c.is_active
ORDER BY c.name;

