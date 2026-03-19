-- =====================================================
-- CREATE HOUSE OF TIKKA'S CAFE OWNER ACCOUNT
-- =====================================================
-- This script creates the complete cafe owner setup for House of Tikka's
-- 
-- STEP 1: Create auth user in Supabase Auth Dashboard FIRST
--   1. Go to: Authentication → Users → Add User
--   2. Email: houseoftikkas.owner@mujfoodclub.in
--   3. Password: HouseOfTikkas@2024 (or set your own)
--   4. Auto Confirm: Yes
--   5. Then run this script
--
-- OR: This script will attempt to create the auth user via SQL
-- =====================================================

DO $$
DECLARE
    v_cafe_id UUID;
    v_owner_id UUID;
    auth_user_exists BOOLEAN;
    default_password TEXT := 'HouseOfTikkas@2024';
BEGIN
    -- Get the House of Tikka's cafe ID
    SELECT id INTO v_cafe_id 
    FROM public.cafes 
    WHERE slug = 'houseoftikkas' 
       OR LOWER(name) LIKE '%house%tikka%';
    
    IF v_cafe_id IS NULL THEN
        RAISE EXCEPTION 'House of Tikka''s cafe not found. Please run add_house_of_tikkas_cafe.sql first.';
    END IF;
    
    RAISE NOTICE '✅ Found House of Tikka''s cafe: %', v_cafe_id;
    
    -- Check if auth user exists
    SELECT EXISTS(
        SELECT 1 FROM auth.users 
        WHERE email = 'houseoftikkas.owner@mujfoodclub.in'
    ) INTO auth_user_exists;
    
    -- If auth user doesn't exist, try to create it
    IF NOT auth_user_exists THEN
        RAISE NOTICE 'Auth user not found. Attempting to create via SQL...';
        
        BEGIN
            INSERT INTO auth.users (
                instance_id,
                id,
                aud,
                role,
                email,
                encrypted_password,
                email_confirmed_at,
                created_at,
                updated_at,
                confirmation_token,
                email_change,
                email_change_token_new,
                recovery_token
            ) VALUES (
                '00000000-0000-0000-0000-000000000000',
                gen_random_uuid(),
                'authenticated',
                'authenticated',
                'houseoftikkas.owner@mujfoodclub.in',
                crypt(default_password, gen_salt('bf')),
                NOW(),
                NOW(),
                NOW(),
                '',
                '',
                '',
                ''
            );
            
            RAISE NOTICE '✅ Auth user created successfully via SQL!';
        EXCEPTION WHEN OTHERS THEN
            RAISE EXCEPTION 'Failed to create auth user via SQL. Please create it manually in Supabase Auth Dashboard:
1. Go to Authentication → Users → Add User
2. Email: houseoftikkas.owner@mujfoodclub.in
3. Password: % (or set your own)
4. Auto Confirm: Yes
5. Then run this script again.', default_password;
        END;
    ELSE
        RAISE NOTICE '✅ Auth user already exists';
    END IF;
    
    -- Get the auth user ID
    SELECT id INTO v_owner_id 
    FROM auth.users 
    WHERE email = 'houseoftikkas.owner@mujfoodclub.in';
    
    IF v_owner_id IS NULL THEN
        RAISE EXCEPTION 'Could not find auth user ID. Please verify the user was created.';
    END IF;
    
    RAISE NOTICE '✅ Found auth user: %', v_owner_id;
    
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
        v_owner_id,
        'houseoftikkas.owner@mujfoodclub.in',
        'House of Tikka''s Cafe Owner',
        'OFF_CAMPUS',
        '9871554348',
        'QR-HOUSEOFTIKKAS-OWNER',
        'HOT001',
        0,
        0,
        'cafe_owner',
        v_cafe_id,
        'off_campus',
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        user_type = 'cafe_owner',
        cafe_id = EXCLUDED.cafe_id,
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
        v_cafe_id,
        v_owner_id,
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
    RAISE NOTICE '';
    RAISE NOTICE '✅ House of Tikka''s cafe owner account created successfully!';
    RAISE NOTICE '📋 Summary:';
    RAISE NOTICE '   Cafe ID: %', v_cafe_id;
    RAISE NOTICE '   Owner Profile ID: %', v_owner_id;
    RAISE NOTICE '   Owner Email: houseoftikkas.owner@mujfoodclub.in';
    RAISE NOTICE '   Default Password: % (please change after first login)', default_password;
END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================

-- 3. Verify the setup
SELECT 'House of Tikka''s Cafe Account Setup:' as status;
SELECT 
    cs.id as staff_id,
    cs.role,
    cs.is_active,
    p.email,
    p.full_name,
    p.user_type,
    p.cafe_id,
    c.name as cafe_name,
    c.slug as cafe_slug,
    c.location_scope
FROM public.cafe_staff cs
JOIN public.profiles p ON cs.user_id = p.id
JOIN public.cafes c ON cs.cafe_id = c.id
WHERE c.slug = 'houseoftikkas' 
   OR LOWER(c.name) LIKE '%house%tikka%';

-- 4. Summary
SELECT '✅ Setup Complete!' as status;
SELECT 
    'The cafe owner account has been created successfully.' as message,
    'The owner can now login to POS Dashboard using:' as login_info,
    'Email: houseoftikkas.owner@mujfoodclub.in' as email,
    'Password: HouseOfTikkas@2024 (default - please change after first login)' as password;

