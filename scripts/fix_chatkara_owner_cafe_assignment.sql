-- =====================================================
-- FIX CHATKARA OWNER CAFE ASSIGNMENT
-- =====================================================
-- Chatkara owner is incorrectly linked to Havmor in cafe_staff
-- This script fixes the assignment to link them to CHATKARA
-- =====================================================

-- 1. Check current Chatkara owner assignments
SELECT '=== CURRENT CHATKARA OWNER ASSIGNMENTS ===' as status;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    c.name as cafe_name
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in';

-- 2. Get Chatkara cafe ID
DO $$
DECLARE
    chatkara_cafe_id UUID;
    chatkara_owner_user_id UUID;
    havmor_cafe_id UUID;
BEGIN
    -- Get Chatkara cafe ID
    SELECT id INTO chatkara_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%chatkara%' 
       OR slug = 'chatkara'
       OR slug LIKE '%chatkara%'
    LIMIT 1;
    
    IF chatkara_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara cafe not found!';
    END IF;
    
    RAISE NOTICE 'Found Chatkara cafe ID: %', chatkara_cafe_id;
    
    -- Get Chatkara owner user ID
    SELECT id INTO chatkara_owner_user_id
    FROM public.profiles
    WHERE email = 'chatkara.owner@mujfoodclub.in';
    
    IF chatkara_owner_user_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara owner profile not found!';
    END IF;
    
    RAISE NOTICE 'Found Chatkara owner user ID: %', chatkara_owner_user_id;
    
    -- Get Havmor cafe ID (to remove incorrect assignment)
    SELECT id INTO havmor_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%havmor%' 
       OR slug = 'havmor'
       OR slug LIKE '%havmor%'
    LIMIT 1;
    
    -- Remove incorrect Havmor assignment
    IF havmor_cafe_id IS NOT NULL THEN
        DELETE FROM public.cafe_staff
        WHERE user_id = chatkara_owner_user_id 
          AND cafe_id = havmor_cafe_id;
        
        RAISE NOTICE 'Removed incorrect Havmor assignment';
    END IF;
    
    -- Add/Update correct Chatkara assignment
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
    
    -- Also update profile.cafe_id for consistency
    UPDATE public.profiles
    SET cafe_id = chatkara_cafe_id,
        updated_at = NOW()
    WHERE id = chatkara_owner_user_id;
    
    RAISE NOTICE '✅ Updated profile.cafe_id for Chatkara owner';
END $$;

-- 3. Verify the fix
SELECT '=== VERIFIED CHATKARA OWNER ASSIGNMENTS ===' as status;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    p.cafe_id as profile_cafe_id,
    c.name as cafe_name
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in';

-- 4. Also verify Pizza Picasso is correct
SELECT '=== PIZZA PICASSO OWNER VERIFICATION ===' as status;
SELECT 
    cs.id,
    cs.cafe_id,
    cs.user_id,
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    p.cafe_id as profile_cafe_id,
    c.name as cafe_name
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in';

