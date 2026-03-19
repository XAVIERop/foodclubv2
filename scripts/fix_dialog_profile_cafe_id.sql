-- Fix Dialog Owner Profile and Cafe Staff Associations
-- This ensures Dialog owner's profile.cafe_id points to Dialog cafe
-- AND that cafe_staff table is correctly linked

-- Step 1: Check current state of Dialog owner
SELECT '=== BEFORE FIX: Dialog Owner Profile ===' as status;

SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c_profile.name as profile_cafe_name,
    cs.cafe_id as staff_cafe_id,
    c_staff.name as staff_cafe_name,
    cs.role as staff_role,
    cs.is_active as staff_active
FROM profiles p
LEFT JOIN cafes c_profile ON p.cafe_id = c_profile.id
LEFT JOIN cafe_staff cs ON p.id = cs.user_id
LEFT JOIN cafes c_staff ON cs.cafe_id = c_staff.id
WHERE p.email = 'dialog.owner@mujfoodclub.in';

-- Step 2: Get Dialog and Chatkara cafe IDs
DO $$
DECLARE
    dialog_cafe_id UUID;
    chatkara_cafe_id UUID;
    dialog_user_id UUID;
    chatkara_user_id UUID;
BEGIN
    -- Get Dialog cafe ID
    SELECT id INTO dialog_cafe_id 
    FROM cafes 
    WHERE name ILIKE '%dialog%' 
    LIMIT 1;
    
    -- Get Chatkara cafe ID
    SELECT id INTO chatkara_cafe_id 
    FROM cafes 
    WHERE name ILIKE '%chatkara%' 
    LIMIT 1;
    
    -- Get Dialog owner user ID
    SELECT id INTO dialog_user_id
    FROM profiles
    WHERE email = 'dialog.owner@mujfoodclub.in'
    LIMIT 1;
    
    -- Get Chatkara owner user ID
    SELECT id INTO chatkara_user_id
    FROM profiles
    WHERE email = 'chatkara.owner@mujfoodclub.in'
    LIMIT 1;
    
    -- Verify all IDs exist
    IF dialog_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Dialog cafe not found';
    END IF;
    
    IF chatkara_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara cafe not found';
    END IF;
    
    IF dialog_user_id IS NULL THEN
        RAISE EXCEPTION 'Dialog owner account not found';
    END IF;
    
    IF chatkara_user_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara owner account not found';
    END IF;
    
    RAISE NOTICE 'Dialog cafe ID: %', dialog_cafe_id;
    RAISE NOTICE 'Chatkara cafe ID: %', chatkara_cafe_id;
    RAISE NOTICE 'Dialog user ID: %', dialog_user_id;
    RAISE NOTICE 'Chatkara user ID: %', chatkara_user_id;
    
    -- Step 3: Fix Dialog owner's profile.cafe_id
    UPDATE profiles
    SET 
        cafe_id = dialog_cafe_id,
        user_type = 'cafe_owner',
        updated_at = NOW()
    WHERE id = dialog_user_id;
    
    RAISE NOTICE '✅ Updated Dialog owner profile.cafe_id to Dialog cafe';
    
    -- Step 4: Fix Chatkara owner's profile.cafe_id (in case it's wrong)
    UPDATE profiles
    SET 
        cafe_id = chatkara_cafe_id,
        user_type = 'cafe_owner',
        updated_at = NOW()
    WHERE id = chatkara_user_id;
    
    RAISE NOTICE '✅ Updated Chatkara owner profile.cafe_id to Chatkara cafe';
    
    -- Step 5: Remove Dialog owner from Chatkara cafe (if incorrectly linked)
    DELETE FROM cafe_staff
    WHERE user_id = dialog_user_id
      AND cafe_id = chatkara_cafe_id;
    
    IF FOUND THEN
        RAISE NOTICE '✅ Removed Dialog owner from Chatkara cafe_staff';
    END IF;
    
    -- Step 6: Remove Chatkara owner from Dialog cafe (if incorrectly linked)
    DELETE FROM cafe_staff
    WHERE user_id = chatkara_user_id
      AND cafe_id = dialog_cafe_id;
    
    IF FOUND THEN
        RAISE NOTICE '✅ Removed Chatkara owner from Dialog cafe_staff';
    END IF;
    
    -- Step 7: Ensure Dialog owner is linked to Dialog cafe in cafe_staff
    INSERT INTO cafe_staff (
        user_id,
        cafe_id,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        dialog_user_id,
        dialog_cafe_id,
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
    
    RAISE NOTICE '✅ Linked Dialog owner to Dialog cafe in cafe_staff table';
    
    -- Step 8: Ensure Chatkara owner is linked to Chatkara cafe in cafe_staff
    INSERT INTO cafe_staff (
        user_id,
        cafe_id,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        chatkara_user_id,
        chatkara_cafe_id,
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
    
    RAISE NOTICE '✅ Linked Chatkara owner to Chatkara cafe in cafe_staff table';
    
END $$;

-- Step 9: Verify after fix
SELECT '=== AFTER FIX: Dialog Owner Profile ===' as status;

SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c_profile.name as profile_cafe_name,
    cs.cafe_id as staff_cafe_id,
    c_staff.name as staff_cafe_name,
    cs.role as staff_role,
    cs.is_active as staff_active
FROM profiles p
LEFT JOIN cafes c_profile ON p.cafe_id = c_profile.id
LEFT JOIN cafe_staff cs ON p.id = cs.user_id AND cs.is_active = true
LEFT JOIN cafes c_staff ON cs.cafe_id = c_staff.id
WHERE p.email = 'dialog.owner@mujfoodclub.in';

-- Step 10: Verify Chatkara owner as well
SELECT '=== AFTER FIX: Chatkara Owner Profile ===' as status;

SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id as profile_cafe_id,
    c_profile.name as profile_cafe_name,
    cs.cafe_id as staff_cafe_id,
    c_staff.name as staff_cafe_name,
    cs.role as staff_role,
    cs.is_active as staff_active
FROM profiles p
LEFT JOIN cafes c_profile ON p.cafe_id = c_profile.id
LEFT JOIN cafe_staff cs ON p.id = cs.user_id AND cs.is_active = true
LEFT JOIN cafes c_staff ON cs.cafe_id = c_staff.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in';

-- Step 11: Final summary
SELECT '=== SUMMARY ===' as status;

SELECT 
    c.name as cafe_name,
    p.email as owner_email,
    p.cafe_id = c.id as profile_correct,
    cs.user_id IS NOT NULL as staff_linked,
    CASE 
        WHEN p.cafe_id = c.id AND cs.user_id IS NOT NULL THEN '✅ Correct'
        ELSE '❌ Issue'
    END as status
FROM cafes c
LEFT JOIN profiles p ON p.cafe_id = c.id AND p.user_type = 'cafe_owner'
LEFT JOIN cafe_staff cs ON cs.cafe_id = c.id AND cs.user_id = p.id AND cs.role = 'owner' AND cs.is_active = true
WHERE c.name ILIKE '%dialog%' OR c.name ILIKE '%chatkara%'
ORDER BY c.name;

SELECT '✅ Fix completed! Dialog owner should now see Dialog cafe in POS Dashboard.' as result;





