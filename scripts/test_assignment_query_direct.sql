-- =====================================================
-- TEST ASSIGNMENT QUERY (Simulating Portal Query)
-- =====================================================
-- This tests if the nested query for orders is blocked by RLS
-- =====================================================

-- First, check if we can see assignments directly (without nested queries)
SELECT 
  'Direct Assignment Query' as test_type,
  da.id,
  da.rider_id,
  da.status,
  da.assigned_at,
  dr.full_name as rider_name,
  dr.user_id
FROM public.delivery_assignments da
JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE dr.email = 'rider1@mujfoodclub.in'
ORDER BY da.assigned_at DESC;

-- Check if orders table RLS might be blocking the nested query
SELECT 
  'Orders RLS Check' as test_type,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'orders'
  AND schemaname = 'public';

-- Test if we can access the order data directly
SELECT 
  'Order Access Test' as test_type,
  o.id,
  o.order_number,
  o.status,
  o.user_id as order_user_id,
  c.name as cafe_name,
  da.id as assignment_id,
  dr.full_name as assigned_rider
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.delivery_assignments da ON da.order_id = o.id
JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE dr.email = 'rider1@mujfoodclub.in'
  AND o.order_number IN ('AMO000015', 'AMO000014', 'BAN000264');

-- Check if profiles table RLS might be blocking user data
SELECT 
  'Profiles RLS Check' as test_type,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'profiles'
  AND schemaname = 'public';

