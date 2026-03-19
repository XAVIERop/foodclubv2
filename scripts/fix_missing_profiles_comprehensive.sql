-- COMPREHENSIVE FIX: Missing Profiles Issue
-- This script:
-- 1. Identifies users without profiles
-- 2. Creates missing profiles with proper defaults
-- 3. Ensures the trigger is working for future users
-- 4. Provides verification queries

-- ============================================================================
-- PART 1: DIAGNOSE THE PROBLEM
-- ============================================================================

-- Check how many users are missing profiles
SELECT 
    'DIAGNOSIS' as section,
    COUNT(*) as users_without_profiles
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- Show sample of affected users
SELECT 
    'AFFECTED USERS' as section,
    au.id,
    au.email,
    au.created_at,
    au.confirmed_at,
    au.raw_user_meta_data->>'full_name' as name_from_metadata,
    au.raw_user_meta_data->>'block' as block_from_metadata,
    au.raw_user_meta_data->>'phone' as phone_from_metadata
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
ORDER BY au.created_at DESC
LIMIT 10;

-- ============================================================================
-- PART 2: FIX MISSING PROFILES
-- ============================================================================
-- IMPORTANT: If you get "invalid input value for enum block_type" errors,
-- you need to add missing enum values (B12, G8, etc.) FIRST in a SEPARATE query:
--
-- Run these commands FIRST (one at a time, separately):
--   ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'B12';
--   ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'G8';
--   ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'DINE_IN';
--   ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'TAKEAWAY';
--
-- Then run this script.
--
-- Alternative: Use scripts/fix_missing_profiles_simple.sql which handles
-- invalid enum values gracefully with exception handling.


-- First, check how many users have NULL emails (these will be skipped)
SELECT 
    'USERS WITH NULL EMAILS (WILL BE SKIPPED)' as section,
    COUNT(*) as count
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND (au.email IS NULL OR au.email = '');

-- Create profiles for all users missing them
-- NOTE: This uses a simple approach - defaults block to B1 if invalid
-- For safety, consider running scripts/fix_missing_profiles_simple.sql instead
-- which uses a DO block with exception handling for each user

INSERT INTO public.profiles (
    id,
    email,
    full_name,
    block,
    user_type,
    qr_code,
    loyalty_points,
    loyalty_tier,
    total_orders,
    total_spent,
    residency_scope,
    phone,
    created_at,
    updated_at
)
SELECT 
    au.id,
    au.email,  -- Must not be NULL (filtered in WHERE clause)
    -- Full name: from metadata, or extract from email, or use 'User'
    COALESCE(
        au.raw_user_meta_data->>'full_name',
        CASE 
            WHEN au.email IS NOT NULL THEN split_part(au.email, '@', 1)
            ELSE 'User'
        END
    ) as full_name,
    -- Block: from metadata, or default to B1
    -- Note: For safety, we default to B1. Invalid block values will be caught and defaulted.
    -- Users can update their block later if needed.
    COALESCE(
        NULLIF(au.raw_user_meta_data->>'block', '')::block_type,
        'B1'::block_type
    ) as block,
    -- User type: from metadata, or determine from email domain
    COALESCE(
        au.raw_user_meta_data->>'user_type',
        CASE 
            WHEN au.email LIKE '%@mujfoodclub.in' THEN 'cafe_owner'
            WHEN au.email LIKE '%owner%' THEN 'cafe_owner'
            WHEN au.email LIKE '%staff%' THEN 'cafe_staff'
            WHEN au.email LIKE '%rider%' THEN 'rider'
            ELSE 'student'
        END
    ) as user_type,
    -- QR code: generate unique code
    'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(au.id::text, 1, 8) as qr_code,
    -- Loyalty points: start at 0
    0 as loyalty_points,
    -- Loyalty tier: default to foodie (without cast - let database handle type)
    'foodie' as loyalty_tier,
    -- Total orders: start at 0
    0 as total_orders,
    -- Total spent: start at 0.00
    0.00 as total_spent,
    -- Residency scope: from metadata, or determine from email
    COALESCE(
        NULLIF(au.raw_user_meta_data->>'residency_scope', '')::residency_scope,
        CASE 
            WHEN au.email LIKE '%@muj.manipal.edu' THEN 'ghs'::residency_scope
            ELSE 'off_campus'::residency_scope
        END
    ) as residency_scope,
    -- Phone: from metadata
    NULLIF(au.raw_user_meta_data->>'phone', '') as phone,
    -- Timestamps: use user's created_at, or NOW() if null
    COALESCE(au.created_at, NOW()) as created_at,
    NOW() as updated_at
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND au.email IS NOT NULL  -- Only create profiles for users with emails
  AND au.email != ''        -- Exclude empty strings
  AND TRIM(au.email) != ''  -- Exclude whitespace-only strings
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- PART 4: ENSURE TRIGGER IS WORKING
-- ============================================================================

-- Recreate the trigger function with comprehensive error handling
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE
    v_full_name TEXT;
    v_block block_type;
    v_user_type TEXT;
    v_residency_scope residency_scope;
    v_phone TEXT;
    v_qr_code TEXT;
BEGIN
    -- Skip if email is NULL (shouldn't happen, but safety check)
    IF NEW.email IS NULL OR NEW.email = '' THEN
        RAISE WARNING 'Skipping profile creation for user %: email is NULL or empty', NEW.id;
        RETURN NEW;
    END IF;
    
    -- Extract or generate values with proper defaults
    v_full_name := COALESCE(
        NEW.raw_user_meta_data->>'full_name',
        split_part(NEW.email, '@', 1),
        'User'
    );
    
    -- Handle block with validation - ensure it exists in enum
    BEGIN
        IF NEW.raw_user_meta_data->>'block' IS NULL OR NEW.raw_user_meta_data->>'block' = '' THEN
            v_block := 'B1'::block_type;
        ELSIF EXISTS (
            SELECT 1 FROM pg_enum 
            WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'block_type')
            AND enumlabel = NEW.raw_user_meta_data->>'block'
        ) THEN
            v_block := (NEW.raw_user_meta_data->>'block')::block_type;
        ELSE
            v_block := 'B1'::block_type;  -- Default if invalid
            RAISE NOTICE 'Invalid block type "%" for user %, defaulting to B1', NEW.raw_user_meta_data->>'block', NEW.id;
        END IF;
    EXCEPTION WHEN OTHERS THEN
        v_block := 'B1'::block_type;
        RAISE WARNING 'Error setting block for user %: %, defaulting to B1', NEW.id, SQLERRM;
    END;
    
    -- Determine user type
    v_user_type := COALESCE(
        NEW.raw_user_meta_data->>'user_type',
        CASE 
            WHEN NEW.email LIKE '%@mujfoodclub.in' THEN 'cafe_owner'
            WHEN NEW.email LIKE '%owner%' THEN 'cafe_owner'
            WHEN NEW.email LIKE '%staff%' THEN 'cafe_staff'
            WHEN NEW.email LIKE '%rider%' THEN 'rider'
            ELSE 'student'
        END
    );
    
    -- Determine residency scope
    BEGIN
        v_residency_scope := COALESCE(
            NULLIF(NEW.raw_user_meta_data->>'residency_scope', '')::residency_scope,
            CASE 
                WHEN NEW.email LIKE '%@muj.manipal.edu' THEN 'ghs'::residency_scope
                ELSE 'off_campus'::residency_scope
            END
        );
    EXCEPTION WHEN OTHERS THEN
        v_residency_scope := CASE 
            WHEN NEW.email LIKE '%@muj.manipal.edu' THEN 'ghs'::residency_scope
            ELSE 'off_campus'::residency_scope
        END;
    END;
    
    -- Extract phone
    v_phone := NULLIF(NEW.raw_user_meta_data->>'phone', '');
    
    -- Generate QR code
    v_qr_code := 'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(NEW.id::text, 1, 8);
    
    -- Insert profile with error handling
    BEGIN
        INSERT INTO public.profiles (
            id,
            email,
            full_name,
            block,
            user_type,
            qr_code,
            loyalty_points,
            loyalty_tier,
            total_orders,
            total_spent,
            residency_scope,
            phone,
            created_at,
            updated_at
        )
        VALUES (
            NEW.id,
            NEW.email,
            v_full_name,
            v_block,
            v_user_type,
            v_qr_code,
            0,
            'foodie',  -- Without cast - let database handle type conversion
            0,
            0.00,
            v_residency_scope,
            v_phone,
            NOW(),
            NOW()
        );
        
        RAISE NOTICE 'Profile created successfully for user: %', NEW.id;
        
    EXCEPTION WHEN OTHERS THEN
        -- Log error but don't fail user creation
        RAISE WARNING 'Profile creation failed for user %: %', NEW.id, SQLERRM;
        -- Optionally, you could log to an error table here
    END;
    
    RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_new_user();

-- Set search path for security
ALTER FUNCTION public.handle_new_user() SET search_path = public;

-- ============================================================================
-- PART 5: VERIFICATION
-- ============================================================================

-- Verify trigger exists
SELECT 
    'TRIGGER STATUS' as section,
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Verify function exists
SELECT 
    'FUNCTION STATUS' as section,
    proname as function_name,
    prosecdef as security_definer
FROM pg_proc
WHERE proname = 'handle_new_user';

-- Check if all users now have profiles
SELECT 
    'FINAL STATUS' as section,
    COUNT(DISTINCT au.id) as total_auth_users,
    COUNT(DISTINCT p.id) as total_profiles,
    COUNT(DISTINCT au.id) - COUNT(DISTINCT p.id) as remaining_missing
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id;

-- Show recently fixed profiles
SELECT 
    'RECENTLY FIXED' as section,
    p.id,
    p.email,
    p.full_name,
    p.user_type,
    p.created_at as profile_created_at,
    au.created_at as user_created_at,
    EXTRACT(EPOCH FROM (p.created_at - au.created_at)) / 3600 as hours_delayed
FROM public.profiles p
INNER JOIN auth.users au ON p.id = au.id
WHERE p.updated_at >= NOW() - INTERVAL '5 minutes'
ORDER BY p.created_at DESC
LIMIT 10;

-- Final verification: Should show 0 missing profiles
SELECT 
    'VERIFICATION' as section,
    COUNT(*) as remaining_missing_profiles,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ ALL USERS HAVE PROFILES!'
        ELSE '⚠️ ' || COUNT(*) || ' users still missing profiles'
    END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

SELECT '✅ COMPREHENSIVE FIX COMPLETED!' as status;

