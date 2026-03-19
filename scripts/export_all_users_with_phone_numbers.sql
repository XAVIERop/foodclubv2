-- Export All Users with Phone Numbers
-- This script exports all user data including phone numbers from the profiles table

-- Main query: Get all users with their phone numbers
SELECT 
    id,
    email,
    full_name,
    phone,
    block,
    user_type,
    residency_scope,
    student_id,
    qr_code,
    loyalty_points,
    loyalty_tier,
    total_orders,
    total_spent,
    created_at,
    updated_at
FROM public.profiles 
ORDER BY created_at DESC;

-- Alternative: Export only users WITH phone numbers
/*
SELECT 
    id,
    email,
    full_name,
    phone,
    block,
    user_type,
    residency_scope,
    student_id,
    created_at
FROM public.profiles 
WHERE phone IS NOT NULL AND phone != ''
ORDER BY created_at DESC;
*/

-- Alternative: Export as CSV-friendly format (comma-separated)
/*
SELECT 
    id || ',' ||
    COALESCE(email, '') || ',' ||
    COALESCE(full_name, '') || ',' ||
    COALESCE(phone, '') || ',' ||
    COALESCE(block::text, '') || ',' ||
    COALESCE(user_type, '') || ',' ||
    COALESCE(residency_scope::text, '') || ',' ||
    COALESCE(created_at::text, '')
FROM public.profiles 
ORDER BY created_at DESC;
*/

-- Statistics: Get summary of users with/without phone numbers
/*
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) as users_with_phone,
    COUNT(CASE WHEN phone IS NULL OR phone = '' THEN 1 END) as users_without_phone,
    ROUND(
        (COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END)::numeric / COUNT(*)) * 100, 
        2
    ) as percentage_with_phone
FROM public.profiles;
*/









