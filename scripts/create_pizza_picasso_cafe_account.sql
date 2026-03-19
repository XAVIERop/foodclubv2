-- =====================================================
-- CREATE PIZZA PICASSO CAFE OWNER ACCOUNT
-- =====================================================
-- This script creates the owner profile and staff entry for Pizza Picasso cafe
-- IMPORTANT: Create the auth user FIRST in Supabase Auth Dashboard before running this script
-- =====================================================

DO $$
DECLARE
    pizza_picasso_cafe_id UUID;
    owner_user_id UUID;
    owner_profile_id UUID;
BEGIN
    -- Step 1: Get Pizza Picasso cafe ID
    SELECT id INTO pizza_picasso_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%pizza%picasso%' OR slug = 'pizzapicasso';
    
    IF pizza_picasso_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Pizza Picasso cafe not found! Please run add_pizza_picasso_cafe.sql first.';
    END IF;
    
    RAISE NOTICE 'Found Pizza Picasso cafe ID: %', pizza_picasso_cafe_id;
    
    -- Step 2: Check if auth user exists
    -- Note: This requires the auth user to be created manually in Supabase Auth Dashboard first
    -- Email: pizzapicasso.owner@mujfoodclub.in (or your preferred email)
    SELECT id INTO owner_user_id
    FROM auth.users
    WHERE email = 'pizzapicasso.owner@mujfoodclub.in';
    
    IF owner_user_id IS NULL THEN
        RAISE EXCEPTION 'Auth user not found! Please create the auth user first in Supabase Auth Dashboard:
1. Go to Authentication → Users → Add User
2. Email: pizzapicasso.owner@mujfoodclub.in
3. Password: (set a secure password, e.g., PizzaPicasso@2024)
4. Auto Confirm: Yes
5. Then run this script again.';
    END IF;
    
    RAISE NOTICE 'Found auth user ID: %', owner_user_id;
    
    -- Step 3: Create or update profile
    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        phone,
        block,
        qr_code,
        residency_scope,
        created_at,
        updated_at
    ) VALUES (
        owner_user_id,
        'pizzapicasso.owner@mujfoodclub.in',
        'Pizza Picasso Owner',
        '9929447755', -- From menu
        'OFF_CAMPUS', -- Off-campus cafe
        'QR_PIZZAPICASSO_OWNER',
        'off_campus',
        NOW(),
        NOW()
    )
    ON CONFLICT (id) 
    DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        block = EXCLUDED.block,
        residency_scope = EXCLUDED.residency_scope,
        updated_at = NOW();
    
    RAISE NOTICE 'Profile created/updated successfully';
    
    -- Step 4: Create or update cafe_staff entry
    INSERT INTO public.cafe_staff (
        cafe_id,
        user_id,
        role,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        pizza_picasso_cafe_id,
        owner_user_id,
        'owner',
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (cafe_id, user_id)
    DO UPDATE SET
        role = EXCLUDED.role,
        is_active = EXCLUDED.is_active,
        updated_at = NOW();
    
    RAISE NOTICE 'Cafe staff entry created/updated successfully';
    
    RAISE NOTICE '✅ Pizza Picasso cafe account setup completed successfully!';
    RAISE NOTICE 'Cafe ID: %', pizza_picasso_cafe_id;
    RAISE NOTICE 'Owner User ID: %', owner_user_id;
    
END $$;

-- Verify the setup
SELECT 
    p.id as user_id,
    p.email,
    p.full_name,
    p.phone,
    c.name as cafe_name,
    c.slug as cafe_slug,
    cs.role,
    cs.is_active
FROM public.profiles p
JOIN public.cafe_staff cs ON cs.user_id = p.id
JOIN public.cafes c ON c.id = cs.cafe_id
WHERE p.email = 'pizzapicasso.owner@mujfoodclub.in';

