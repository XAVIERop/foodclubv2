-- Link Dialog Owner Account and Fix Associations
-- This script assumes the Dialog owner account already exists in auth.users
-- Run this after creating the auth user manually

-- Step 1: Create profile entry for Dialog owner (if it doesn't exist)
INSERT INTO profiles (
    id,
    email,
    full_name,
    user_type,
    created_at,
    updated_at
)
SELECT 
    au.id,
    'dialog.owner@mujfoodclub.in',
    'Dialog Cafe Owner',
    'cafe_owner',
    NOW(),
    NOW()
FROM auth.users au
WHERE au.email = 'dialog.owner@mujfoodclub.in'
  AND NOT EXISTS (
      SELECT 1 FROM profiles p WHERE p.id = au.id
  );

-- Step 2: Get Dialog and Chatkara cafe IDs, and user IDs
DO $$
DECLARE
    dialog_cafe_id UUID;
    chatkara_cafe_id UUID;
    chatkara_user_id UUID;
    dialog_user_id UUID;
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
    
    -- Get Chatkara owner user ID
    SELECT id INTO chatkara_user_id
    FROM profiles
    WHERE email = 'chatkara.owner@mujfoodclub.in'
    LIMIT 1;
    
    -- Get Dialog owner user ID
    SELECT id INTO dialog_user_id
    FROM profiles
    WHERE email = 'dialog.owner@mujfoodclub.in'
    LIMIT 1;
    
    -- Verify Dialog cafe exists
    IF dialog_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Dialog cafe not found in database';
    END IF;
    
    -- Verify Chatkara cafe exists
    IF chatkara_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara cafe not found in database';
    END IF;
    
    -- Verify Chatkara owner exists
    IF chatkara_user_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara owner account (chatkara.owner@mujfoodclub.in) not found';
    END IF;
    
    -- Verify Dialog owner exists
    IF dialog_user_id IS NULL THEN
        RAISE EXCEPTION 'Dialog owner account (dialog.owner@mujfoodclub.in) not found in profiles. Make sure auth user was created first.';
    END IF;
    
    RAISE NOTICE 'Found Dialog cafe ID: %', dialog_cafe_id;
    RAISE NOTICE 'Found Chatkara cafe ID: %', chatkara_cafe_id;
    RAISE NOTICE 'Found Chatkara owner user ID: %', chatkara_user_id;
    RAISE NOTICE 'Found Dialog owner user ID: %', dialog_user_id;
    
    -- Step 3: Remove incorrect Dialog association for Chatkara owner
    DELETE FROM cafe_staff
    WHERE user_id = chatkara_user_id
      AND cafe_id = dialog_cafe_id;
    
    IF FOUND THEN
        RAISE NOTICE '✅ Removed Chatkara owner from Dialog cafe';
    ELSE
        RAISE NOTICE 'ℹ️  Chatkara owner was not linked to Dialog cafe (already correct)';
    END IF;
    
    -- Step 4: Ensure Chatkara owner is linked to Chatkara cafe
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
    
    RAISE NOTICE '✅ Linked Chatkara owner to Chatkara cafe';
    
    -- Step 5: Link Dialog owner to Dialog cafe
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
    
    RAISE NOTICE '✅ Linked Dialog owner to Dialog cafe';
    
END $$;

-- Step 6: Verify the final state
SELECT '=== VERIFICATION: Final State ===' as status;

SELECT 
    c.name as cafe_name,
    p.email,
    p.full_name,
    cs.role,
    cs.is_active,
    cs.created_at as linked_at
FROM cafe_staff cs
JOIN profiles p ON cs.user_id = p.id
JOIN cafes c ON cs.cafe_id = c.id
WHERE (p.email = 'chatkara.owner@mujfoodclub.in' OR p.email = 'dialog.owner@mujfoodclub.in')
  AND cs.is_active = true
ORDER BY c.name, cs.role;

-- Step 7: Summary
SELECT '=== SUMMARY ===' as status;

SELECT 
    c.name as cafe_name,
    p.email as owner_email,
    p.full_name as owner_name,
    CASE 
        WHEN cs.user_id IS NOT NULL THEN '✅ Linked'
        ELSE '❌ Not Linked'
    END as status
FROM cafes c
LEFT JOIN cafe_staff cs ON c.id = cs.cafe_id AND cs.role = 'owner' AND cs.is_active = true
LEFT JOIN profiles p ON cs.user_id = p.id
WHERE c.name ILIKE '%dialog%' OR c.name ILIKE '%chatkara%'
ORDER BY c.name;

SELECT '✅ Fix completed! Dialog owner is now linked to Dialog cafe, and Chatkara owner is linked to Chatkara cafe.' as result;





