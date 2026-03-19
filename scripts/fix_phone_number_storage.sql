-- Fix Phone Number Storage Issue
-- This script fixes the trigger to include phone numbers and attempts to recover phone numbers from user metadata

-- 1. Update the handle_new_user trigger function to include phone number
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
    profile_block block_type;
    profile_full_name TEXT;
    profile_phone TEXT;
    profile_qr_code TEXT;
    profile_residency_scope TEXT;
BEGIN
    -- Extract data from user metadata with fallbacks
    profile_full_name := COALESCE(
        NEW.raw_user_meta_data->>'full_name', 
        split_part(NEW.email, '@', 1)
    );
    
    -- Extract phone number from user metadata
    profile_phone := COALESCE(
        NEW.raw_user_meta_data->>'phone',
        NULL
    );
    
    -- Extract residency scope
    profile_residency_scope := COALESCE(
        NEW.raw_user_meta_data->>'residency_scope',
        'ghs'
    );
    
    -- Handle block with proper type casting
    BEGIN
        profile_block := COALESCE(
            (NEW.raw_user_meta_data->>'block')::block_type,
            (NEW.raw_user_meta_data->>'custom_block')::block_type,
            'B1'::block_type
        );
    EXCEPTION WHEN OTHERS THEN
        profile_block := 'B1'::block_type;
    END;
    
    -- Generate QR code
    profile_qr_code := 'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(NEW.id::text, 1, 8);
    
    -- Insert profile with ALL fields including phone
    INSERT INTO public.profiles (
        id, 
        email, 
        full_name,
        block,
        phone,
        residency_scope,
        user_type,
        qr_code,
        loyalty_points,
        loyalty_tier,
        total_orders,
        total_spent,
        created_at,
        updated_at
    )
    VALUES (
        NEW.id,
        NEW.email,
        profile_full_name,
        profile_block,
        profile_phone,
        profile_residency_scope::text,
        'student',
        profile_qr_code,
        0,
        'foodie'::loyalty_tier,
        0,
        0.00,
        NOW(),
        NOW()
    );
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error but don't fail user creation
        RAISE WARNING 'Error creating profile for user %: %', NEW.id, SQLERRM;
        RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_new_user();

-- 2. Attempt to recover phone numbers from user metadata for existing users
-- Update profiles that don't have phone numbers but have them in auth.users metadata
UPDATE public.profiles p
SET phone = (
    SELECT raw_user_meta_data->>'phone' 
    FROM auth.users 
    WHERE id = p.id 
    AND raw_user_meta_data->>'phone' IS NOT NULL
    AND raw_user_meta_data->>'phone' != ''
    LIMIT 1
)
WHERE (p.phone IS NULL OR p.phone = '')
AND EXISTS (
    SELECT 1 FROM auth.users u 
    WHERE u.id = p.id
    AND u.raw_user_meta_data->>'phone' IS NOT NULL
    AND u.raw_user_meta_data->>'phone' != ''
);

-- 4. Show statistics
SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) as profiles_with_phone,
    COUNT(CASE WHEN phone IS NULL OR phone = '' THEN 1 END) as profiles_without_phone,
    ROUND(100.0 * COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) / COUNT(*), 2) as percentage_with_phone
FROM public.profiles;

-- 5. Show sample of recovered phone numbers
SELECT 
    p.id,
    p.email,
    p.full_name,
    p.phone,
    p.updated_at
FROM public.profiles p
WHERE p.phone IS NOT NULL 
AND p.phone != ''
AND p.updated_at > NOW() - INTERVAL '1 minute'
ORDER BY p.updated_at DESC
LIMIT 10;

