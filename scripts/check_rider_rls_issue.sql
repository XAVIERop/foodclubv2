-- =====================================================
-- CHECK RIDER RLS ISSUE
-- =====================================================
-- This checks if Rider 1's user_id is properly linked
-- =====================================================

-- Check Rider 1's user_id and auth account
SELECT 
  'Rider 1 Account Check' as check_type,
  dr.id as rider_id,
  dr.full_name,
  dr.email,
  dr.user_id as rider_user_id,
  au.id as auth_user_id,
  au.email as auth_email,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ Rider has no user_id - RLS will block'
    WHEN au.id IS NULL THEN '❌ Auth account does not exist'
    WHEN dr.user_id = au.id THEN '✅ user_id matches auth account'
    ELSE '❌ user_id mismatch'
  END as status
FROM public.delivery_riders dr
LEFT JOIN auth.users au ON dr.user_id = au.id
WHERE dr.full_name = 'Rider 1'
  OR dr.email = 'rider1@mujfoodclub.in';

-- Check if assignments exist for Rider 1
SELECT 
  'Rider 1 Assignments Check' as check_type,
  da.id as assignment_id,
  da.rider_id,
  da.status,
  dr.full_name as rider_name,
  dr.user_id as rider_user_id,
  o.order_number,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ Cannot see - no user_id'
    ELSE '✅ Should be visible if user_id matches auth.uid()'
  END as visibility_status
FROM public.delivery_assignments da
JOIN public.delivery_riders dr ON da.rider_id = dr.id
JOIN public.orders o ON da.order_id = o.id
WHERE dr.full_name = 'Rider 1'
  OR dr.email = 'rider1@mujfoodclub.in'
ORDER BY da.assigned_at DESC;

-- Test RLS policy directly (simulate what the portal query does)
-- This shows what assignments Rider 1 SHOULD be able to see
SELECT 
  'RLS Policy Test' as check_type,
  da.id as assignment_id,
  da.rider_id,
  dr.user_id as rider_user_id,
  o.order_number,
  -- This simulates the RLS check
  CASE 
    WHEN dr.user_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = dr.user_id
    ) THEN '✅ Would pass RLS check'
    ELSE '❌ Would fail RLS check'
  END as rls_check_result
FROM public.delivery_assignments da
JOIN public.delivery_riders dr ON da.rider_id = dr.id
JOIN public.orders o ON da.order_id = o.id
WHERE dr.full_name = 'Rider 1'
  OR dr.email = 'rider1@mujfoodclub.in'
ORDER BY da.assigned_at DESC;

