-- =====================================================
-- CHECK DELIVERY RIDER CREDENTIALS
-- =====================================================
-- Shows which riders exist and if they have auth accounts
-- =====================================================

-- Check all riders
SELECT 
  'Rider Info' as info,
  dr.id as rider_id,
  dr.full_name,
  dr.phone,
  dr.email,
  dr.user_id,
  dr.status,
  dr.is_active,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ No Auth Account'
    WHEN EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = dr.user_id
    ) THEN '✅ Has Auth Account'
    ELSE '❌ Auth Account Missing'
  END as auth_status
FROM public.delivery_riders dr
ORDER BY dr.created_at DESC;

-- Check if auth accounts exist for rider emails
SELECT 
  'Auth Account Check' as info,
  dr.email,
  dr.full_name,
  CASE 
    WHEN au.id IS NOT NULL THEN '✅ Auth account exists'
    ELSE '❌ No auth account'
  END as status,
  au.id as auth_user_id,
  au.email as auth_email
FROM public.delivery_riders dr
LEFT JOIN auth.users au ON au.email = dr.email
WHERE dr.is_active = true
ORDER BY dr.created_at DESC;


