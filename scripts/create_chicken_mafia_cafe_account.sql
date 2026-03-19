-- =====================================================
-- CREATE CHICKEN MAFIA CAFE OWNER ACCOUNT
-- =====================================================
-- IMPORTANT: You must create the auth user FIRST!
-- 
-- OPTION 1 (Recommended): Use Supabase Auth Dashboard
-- 1. Go to: Authentication → Users → Add User
-- 2. Email: chickenmafia.owner@mujfoodclub.in
-- 3. Password: (set a secure password, e.g., ChickenMafia@2024)
-- 4. Auto Confirm: Yes
-- 5. Then run this script
-- =====================================================

DO $$
DECLARE
    chicken_mafia_cafe_id UUID;
    chicken_mafia_owner_id UUID;
    auth_user_exists BOOLEAN;
BEGIN
    -- Get the cafe ID
    SELECT id INTO chicken_mafia_cafe_id 
    FROM public.cafes 
    WHERE slug = 'chickenmafia' 
       OR LOWER(name) LIKE '%chicken%mafia%';
    
    IF chicken_mafia_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Chicken Mafia cafe not found. Please ensure the cafe exists in the database. Run add_chicken_mafia_cafe.sql first.';
    END IF;
    
    RAISE NOTICE '✅ Found Chicken Mafia cafe: %', chicken_mafia_cafe_id;
    
    -- Check if auth user exists
    SELECT EXISTS(
        SELECT 1 FROM auth.users 
        WHERE email = 'chickenmafia.owner@mujfoodclub.in'
    ) INTO auth_user_exists;
    
    IF NOT auth_user_exists THEN
        RAISE EXCEPTION 'Auth user not found! Please create the auth user first in Supabase Auth Dashboard:
1. Go to Authentication → Users → Add User
2. Email: chickenmafia.owner@mujfoodclub.in
3. Password: (set a secure password, e.g., ChickenMafia@2024)
4. Auto Confirm: Yes
5. Then run this script again.';
    END IF;
    
    -- Get the auth user ID
    SELECT id INTO chicken_mafia_owner_id 
    FROM auth.users 
    WHERE email = 'chickenmafia.owner@mujfoodclub.in';
    
    RAISE NOTICE '✅ Found auth user: %', chicken_mafia_owner_id;
    
    -- 1. Create or update cafe owner profile (using auth user ID)
    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        block,
        phone,
        qr_code,
        student_id,
        total_orders,
        total_spent,
        user_type,
        cafe_id,
        residency_scope,
        created_at,
        updated_at
    ) VALUES (
        chicken_mafia_owner_id,  -- Use the auth user ID
        'chickenmafia.owner@mujfoodclub.in',
        'Chicken Mafia Cafe Owner',
        'OFF_CAMPUS',
        '0000000000',  -- Update with actual phone number if needed
        'QR-CHICKEN-MAFIA-OWNER',
        'CM001',
        0,
        0,
        'cafe_owner',
        chicken_mafia_cafe_id,  -- Set cafe_id in profile
        'off_campus',
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        user_type = 'cafe_owner',
        cafe_id = EXCLUDED.cafe_id,  -- Update cafe_id on conflict
        updated_at = NOW();
    
    RAISE NOTICE '✅ Profile created/updated';
    
    -- 2. Create cafe staff record linking owner to cafe
    INSERT INTO public.cafe_staff (
        id,
        cafe_id,
        user_id,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        chicken_mafia_cafe_id,
        chicken_mafia_owner_id,
        'owner',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (cafe_id, user_id) DO UPDATE SET
        role = 'owner',
        is_active = true,
        updated_at = NOW();
    
    RAISE NOTICE '✅ Cafe staff record created/updated';
    RAISE NOTICE '✅ Chicken Mafia cafe owner account created successfully!';
    RAISE NOTICE '📋 Summary:';
    RAISE NOTICE '   Cafe ID: %', chicken_mafia_cafe_id;
    RAISE NOTICE '   Owner Profile ID: %', chicken_mafia_owner_id;
    RAISE NOTICE '   Owner Email: chickenmafia.owner@mujfoodclub.in';
END $$;

-- 3. Verify the setup
SELECT 'Chicken Mafia Cafe Account Setup:' as status;
SELECT 
    cs.id as staff_id,
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    p.user_type,
    c.name as cafe_name,
    c.slug as cafe_slug,
    c.location_scope
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE c.slug = 'chickenmafia' 
   OR LOWER(c.name) LIKE '%chicken%mafia%';

-- 4. Summary
SELECT '✅ Setup Complete!' as status;
SELECT 
    'The cafe owner account has been created successfully.' as message,
    'The owner can now login to POS Dashboard using:' as login_info,
    'Email: chickenmafia.owner@mujfoodclub.in' as email;


