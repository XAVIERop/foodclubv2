-- =====================================================
-- CREATE BLACK PEARL CAFE OWNER ACCOUNT
-- =====================================================
-- IMPORTANT: You must create the auth user FIRST!
-- 
-- OPTION 1 (Recommended): Use Supabase Auth Dashboard
-- 1. Go to: Authentication → Users → Add User
-- 2. Email: blackpearlcafe.owner@mujfoodclub.in
-- 3. Password: (set a secure password, e.g., Blackpearlcafe@2024)
-- 4. Auto Confirm: Yes
-- 5. Then run this script
--
-- OPTION 2: Try the alternative script that creates auth user via SQL
-- Run: scripts/add_black_pearl_cafe_account_with_auth.sql
-- (This may not work due to RLS policies - if it fails, use Option 1)
-- =====================================================

DO $$
DECLARE
    black_pearl_cafe_id UUID;
    black_pearl_owner_id UUID;
    auth_user_exists BOOLEAN;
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
    
    IF NOT auth_user_exists THEN
        RAISE EXCEPTION 'Auth user not found! Please create the auth user first in Supabase Auth Dashboard:
1. Go to Authentication → Users → Add User
2. Email: blackpearlcafe.owner@mujfoodclub.in
3. Password: (set a secure password, e.g., Blackpearlcafe@2024)
4. Auto Confirm: Yes
5. Then run this script again.';
    END IF;
    
    -- Get the auth user ID
    SELECT id INTO black_pearl_owner_id 
    FROM auth.users 
    WHERE email = 'blackpearlcafe.owner@mujfoodclub.in';
    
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
    
    RAISE NOTICE 'Black Pearl Cafe owner account created successfully!';
    RAISE NOTICE 'Cafe ID: %', black_pearl_cafe_id;
    RAISE NOTICE 'Owner Profile ID: %', black_pearl_owner_id;
    RAISE NOTICE 'Owner Email: blackpearlcafe.owner@mujfoodclub.in';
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
    'Email: blackpearlcafe.owner@mujfoodclub.in' as email;

