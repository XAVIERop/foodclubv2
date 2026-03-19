-- SIMPLE FIX: Create profiles for users missing them
-- This version uses a DO block with exception handling to safely handle invalid enum values

DO $$
DECLARE
    user_record RECORD;
    block_value block_type;
    profile_created_count INTEGER := 0;
    profile_error_count INTEGER := 0;
BEGIN
    -- Loop through users without profiles
    FOR user_record IN
        SELECT 
            au.id,
            au.email,
            au.raw_user_meta_data,
            au.created_at
        FROM auth.users au
        LEFT JOIN public.profiles p ON au.id = p.id
        WHERE p.id IS NULL
          AND au.email IS NOT NULL
          AND au.email != ''
          AND TRIM(au.email) != ''
    LOOP
        BEGIN
            -- Determine block value with error handling
            BEGIN
                IF user_record.raw_user_meta_data->>'block' IS NULL 
                   OR user_record.raw_user_meta_data->>'block' = '' 
                THEN
                    block_value := 'B1'::block_type;
                ELSE
                    block_value := (user_record.raw_user_meta_data->>'block')::block_type;
                END IF;
            EXCEPTION WHEN OTHERS THEN
                -- Invalid block value, default to B1
                block_value := 'B1'::block_type;
                RAISE NOTICE 'Invalid block value for user %, defaulting to B1', user_record.email;
            END;
            
            -- Insert profile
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
                user_record.id,
                user_record.email,
                COALESCE(
                    user_record.raw_user_meta_data->>'full_name',
                    split_part(user_record.email, '@', 1),
                    'User'
                ),
                block_value,
                COALESCE(
                    user_record.raw_user_meta_data->>'user_type',
                    CASE 
                        WHEN user_record.email LIKE '%@mujfoodclub.in' THEN 'cafe_owner'
                        WHEN user_record.email LIKE '%owner%' THEN 'cafe_owner'
                        WHEN user_record.email LIKE '%staff%' THEN 'cafe_staff'
                        WHEN user_record.email LIKE '%rider%' THEN 'rider'
                        ELSE 'student'
                    END
                ),
                'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(user_record.id::text, 1, 8),
                0,
                'foodie',
                0,
                0.00,
                COALESCE(
                    NULLIF(user_record.raw_user_meta_data->>'residency_scope', '')::residency_scope,
                    CASE 
                        WHEN user_record.email LIKE '%@muj.manipal.edu' THEN 'ghs'::residency_scope
                        ELSE 'off_campus'::residency_scope
                    END
                ),
                NULLIF(user_record.raw_user_meta_data->>'phone', ''),
                COALESCE(user_record.created_at, NOW()),
                NOW()
            )
            ON CONFLICT (id) DO NOTHING;
            
            profile_created_count := profile_created_count + 1;
            
        EXCEPTION WHEN OTHERS THEN
            profile_error_count := profile_error_count + 1;
            RAISE WARNING 'Failed to create profile for user % (%): %', user_record.email, user_record.id, SQLERRM;
        END;
    END LOOP;
    
    RAISE NOTICE 'Profile creation complete: % created, % errors', profile_created_count, profile_error_count;
END $$;

-- Show results
SELECT 
    'PROFILES CREATED' as status,
    COUNT(*) as remaining_missing_profiles
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
  AND au.email IS NOT NULL;





