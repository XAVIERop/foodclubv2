-- Fix Dialog and Chatkara Cafe Owner Associations
-- This script fixes the incorrect association where Chatkara owner is linked to Dialog cafe

-- Step 1: Check current state
SELECT '=== CURRENT STATE ===' as status;

SELECT 
    cs.user_id,
    p.full_name,
    p.email,
    cs.role,
    cs.is_active,
    c.name as cafe_name,
    c.id as cafe_id
FROM cafe_staff cs
JOIN profiles p ON cs.user_id = p.id
JOIN cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in'
   OR c.name ILIKE '%dialog%'
   OR c.name ILIKE '%chatkara%'
ORDER BY c.name, cs.role;

-- Step 2: Get Dialog and Chatkara cafe IDs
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
    
    -- Get Dialog owner user ID (if exists)
    SELECT id INTO dialog_user_id
    FROM profiles
    WHERE email = 'dialog.owner@mujfoodclub.in'
    LIMIT 1;
    
    -- Check if Dialog cafe exists
    IF dialog_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Dialog cafe not found in database';
    END IF;
    
    -- Check if Chatkara cafe exists
    IF chatkara_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara cafe not found in database';
    END IF;
    
    -- Check if Chatkara owner exists
    IF chatkara_user_id IS NULL THEN
        RAISE EXCEPTION 'Chatkara owner account (chatkara.owner@mujfoodclub.in) not found';
    END IF;
    
    -- Step 3: Remove incorrect Dialog association for Chatkara owner
    DELETE FROM cafe_staff
    WHERE user_id = chatkara_user_id
      AND cafe_id = dialog_cafe_id;
    
    RAISE NOTICE 'Removed Chatkara owner from Dialog cafe';
    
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
    
    RAISE NOTICE 'Linked Chatkara owner to Chatkara cafe';
    
    -- Step 5: Handle Dialog owner account
    -- If Dialog owner account exists in profiles, link it to Dialog cafe
    IF dialog_user_id IS NOT NULL THEN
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
        
        RAISE NOTICE 'Linked Dialog owner (dialog.owner@mujfoodclub.in) to Dialog cafe';
    ELSE
        RAISE NOTICE 'WARNING: Dialog owner account (dialog.owner@mujfoodclub.in) does not exist in profiles table.';
        RAISE NOTICE 'You need to create this account first through Supabase Auth Dashboard or API.';
        RAISE NOTICE 'Email: dialog.owner@mujfoodclub.in';
        RAISE NOTICE 'Password: Dialog@2024';
        RAISE NOTICE 'After creating the auth user, run this query to create the profile:';
        RAISE NOTICE 'INSERT INTO profiles (id, email, full_name, user_type, created_at, updated_at)';
        RAISE NOTICE 'SELECT id, ''dialog.owner@mujfoodclub.in'', ''Dialog Cafe Owner'', ''cafe_owner'', NOW(), NOW()';
        RAISE NOTICE 'FROM auth.users WHERE email = ''dialog.owner@mujfoodclub.in'';';
    END IF;
    
END $$;

-- Step 6: Verify the fix
SELECT '=== AFTER FIX ===' as status;

SELECT 
    cs.user_id,
    p.full_name,
    p.email,
    cs.role,
    cs.is_active,
    c.name as cafe_name,
    c.id as cafe_id
FROM cafe_staff cs
JOIN profiles p ON cs.user_id = p.id
JOIN cafes c ON cs.cafe_id = c.id
WHERE p.email = 'chatkara.owner@mujfoodclub.in'
   OR p.email = 'dialog.owner@mujfoodclub.in'
   OR c.name ILIKE '%dialog%'
   OR c.name ILIKE '%chatkara%'
ORDER BY c.name, cs.role;

-- Step 7: Summary
SELECT '=== SUMMARY ===' as status;

SELECT 
    c.name as cafe_name,
    COUNT(cs.user_id) as staff_count,
    COUNT(CASE WHEN cs.role = 'owner' THEN 1 END) as owner_count,
    STRING_AGG(p.email, ', ') as staff_emails
FROM cafes c
LEFT JOIN cafe_staff cs ON c.id = cs.cafe_id AND cs.is_active = true
LEFT JOIN profiles p ON cs.user_id = p.id
WHERE c.name ILIKE '%dialog%' OR c.name ILIKE '%chatkara%'
GROUP BY c.name
ORDER BY c.name;





