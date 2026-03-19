-- FIX: Create profiles for users missing them
-- This script creates profiles for all auth.users who don't have corresponding profiles

-- Step 1: Verify we're targeting the right users
SELECT 
    COUNT(*) as users_to_fix
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- Step 2: Create missing profiles
-- This uses the same logic as the trigger function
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
    au.email,
    COALESCE(
        au.raw_user_meta_data->>'full_name',
        split_part(au.email, '@', 1)
    ) as full_name,
    COALESCE(
        (au.raw_user_meta_data->>'block')::block_type,
        'B1'::block_type
    ) as block,
    COALESCE(
        au.raw_user_meta_data->>'user_type',
        'student'
    ) as user_type,
    'FC' || substr(md5(random()::text), 1, 8) || '_' || substr(au.id::text, 1, 8) as qr_code,
    0 as loyalty_points,
    'foodie' as loyalty_tier,  -- Without cast - let database handle type conversion
    0 as total_orders,
    0.00 as total_spent,
    COALESCE(
        (au.raw_user_meta_data->>'residency_scope')::residency_scope,
        CASE 
            WHEN au.email LIKE '%@muj.manipal.edu' THEN 'ghs'::residency_scope
            ELSE 'off_campus'::residency_scope
        END
    ) as residency_scope,
    au.raw_user_meta_data->>'phone' as phone,
    au.created_at,
    NOW() as updated_at
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Step 3: Verify the fix
SELECT 
    '✅ Profiles created successfully!' as status,
    COUNT(*) as remaining_missing_profiles
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE p.id IS NULL;

-- Step 4: Show summary of fixed profiles
SELECT 
    COUNT(*) as profiles_fixed,
    COUNT(CASE WHEN user_type = 'student' THEN 1 END) as students,
    COUNT(CASE WHEN user_type != 'student' THEN 1 END) as non_students
FROM public.profiles p
WHERE p.created_at >= NOW() - INTERVAL '1 minute'
  AND EXISTS (
      SELECT 1 
      FROM auth.users au 
      WHERE au.id = p.id 
        AND au.created_at < NOW() - INTERVAL '1 minute'
  );

