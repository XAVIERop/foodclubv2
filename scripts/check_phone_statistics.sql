-- Check Phone Number Statistics
-- Run this to see how many profiles have phone numbers

SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) as profiles_with_phone,
    COUNT(CASE WHEN phone IS NULL OR phone = '' THEN 1 END) as profiles_without_phone,
    ROUND(100.0 * COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) / COUNT(*), 2) as percentage_with_phone
FROM public.profiles;

-- Show breakdown by user type
SELECT 
    user_type,
    COUNT(*) as total,
    COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) as with_phone,
    COUNT(CASE WHEN phone IS NULL OR phone = '' THEN 1 END) as without_phone,
    ROUND(100.0 * COUNT(CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 END) / COUNT(*), 2) as percentage_with_phone
FROM public.profiles
GROUP BY user_type
ORDER BY total DESC;

-- Show recent profiles with phone numbers (last 20)
SELECT 
    id,
    email,
    full_name,
    phone,
    user_type,
    created_at,
    updated_at
FROM public.profiles
WHERE phone IS NOT NULL 
AND phone != ''
ORDER BY updated_at DESC
LIMIT 20;

-- Show profiles still missing phone numbers (sample of 20)
SELECT 
    id,
    email,
    full_name,
    user_type,
    created_at
FROM public.profiles
WHERE phone IS NULL 
OR phone = ''
ORDER BY created_at DESC
LIMIT 20;



