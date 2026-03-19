-- =====================================================
-- CREATE BLACK PEARL CAFE OWNER ACCOUNT (WITH AUTH USER CREATION)
-- =====================================================
-- This script attempts to create the auth user via SQL
-- If this doesn't work, use the Supabase Auth Dashboard method instead
-- =====================================================

DO $$
DECLARE
    black_pearl_cafe_id UUID;
    black_pearl_owner_id UUID;
    auth_user_exists BOOLEAN;
    default_password TEXT := 'Blackpearlcafe@2024'; -- Default password
BEGIN
    -- Get the cafe ID
    SELECT id INTO black_pearl_cafe_id 
    FROM public.cafes 
    WHERE slug = 'blackpearlcafe' OR LOWER(name) LIKE '%black%pearl%';
    
    IF black_pearl_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Black Pearl Cafe not found. Please run add_black_pearl_cafe.sql first.';
    END IF;
    
    -- Check if auth user exists
    SELECT EXISTS(
        SELECT 1 FROM auth.users 
        WHERE email = 'blackpearlcafe.owner@mujfoodclub.in'
    ) INTO auth_user_exists;
    
    -- If auth user doesn't exist, try to create it
    IF NOT auth_user_exists THEN
        RAISE NOTICE 'Auth user not found. Attempting to create via SQL...';
        
        -- Try to create auth user (this might fail due to RLS policies)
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
                'blackpearlcafe.owner@mujfoodclub.in',
                crypt(default_password, gen_salt('bf')),
                NOW(),
                NOW(),
                NOW(),
                '',
                '',
                '',
                ''
            );
            
            RAISE NOTICE 'Auth user created successfully via SQL!';
        EXCEPTION WHEN OTHERS THEN
            RAISE EXCEPTION 'Failed to create auth user via SQL. Please create it manually in Supabase Auth Dashboard:
1. Go to Authentication → Users → Add User
2. Email: blackpearlcafe.owner@mujfoodclub.in
3. Password: % (or set your own)
4. Auto Confirm: Yes
5. Then run add_black_pearl_cafe_account.sql instead.', default_password;
        END;
    END IF;
    
    -- Get the auth user ID
    SELECT id INTO black_pearl_owner_id 
    FROM auth.users 
    WHERE email = 'blackpearlcafe.owner@mujfoodclub.in';
    
    IF black_pearl_owner_id IS NULL THEN
        RAISE EXCEPTION 'Could not find auth user ID. Please verify the user was created.';
    END IF;
    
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
        black_pearl_owner_id,  -- Use the auth user ID
        'blackpearlcafe.owner@mujfoodclub.in',
        'Black Pearl Cafe Owner',
        'OFF_CAMPUS',
        '0000000000',  -- Update with actual phone number
        'QR-BLACKPEARL-OWNER',
        'BPC001',
        0,
        0,
        'cafe_owner',
        black_pearl_cafe_id,  -- Set cafe_id in profile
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
        black_pearl_cafe_id,
        black_pearl_owner_id,
        'owner',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (cafe_id, user_id) DO UPDATE SET
        role = 'owner',
        is_active = true,
        updated_at = NOW();
    
    RAISE NOTICE '✅ Black Pearl Cafe owner account created successfully!';
    RAISE NOTICE 'Cafe ID: %', black_pearl_cafe_id;
    RAISE NOTICE 'Owner Profile ID: %', black_pearl_owner_id;
    RAISE NOTICE 'Owner Email: blackpearlcafe.owner@mujfoodclub.in';
    RAISE NOTICE 'Default Password: % (Please change this after first login)', default_password;
END $$;

-- 3. Verify the setup
SELECT 'Black Pearl Cafe Account Setup:' as status;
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
WHERE c.slug = 'blackpearlcafe' OR LOWER(c.name) LIKE '%black%pearl%';

-- 4. Summary
SELECT '✅ Setup Complete!' as status;
SELECT 
    'The cafe owner account has been created successfully.' as message,
    'The owner can now login to POS Dashboard using:' as login_info,
    'Email: blackpearlcafe.owner@mujfoodclub.in' as email,
    'Password: Blackpearlcafe@2024 (default - please change after first login)' as password;

