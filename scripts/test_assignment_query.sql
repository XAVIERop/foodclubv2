-- =====================================================
-- TEST ASSIGNMENT QUERY (Same as Portal)
-- =====================================================
-- This simulates the exact query the portal makes
-- Run this as Rider 1's user (or check what it returns)
-- =====================================================

-- First, get Rider 1's ID
SELECT 
  'Rider 1 Info' as check_type,
  id as rider_id,
  full_name,
  email,
  user_id
FROM public.delivery_riders
WHERE full_name = 'Rider 1'
  OR email = 'rider1@mujfoodclub.in'
LIMIT 1;

-- Then test the assignment query (replace RIDER_ID_HERE with the id above)
-- This is the exact query the portal uses
SELECT 
  da.*,
  o.id as order_id,
  o.order_number,
  o.status as order_status,
  c.name as cafe_name
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
JOIN public.cafes c ON o.cafe_id = c.id
WHERE da.rider_id = '66f311ea-0b46-481e-a867-476e3a6e914e'  -- Rider 1's ID from earlier query
ORDER BY da.assigned_at DESC;

-- Check if orders are accessible (RLS might block nested query)
SELECT 
  'Order Access Check' as check_type,
  o.id,
  o.order_number,
  o.status,
  c.name as cafe_name,
  -- Check if this order would be visible to riders
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.order_id = o.id
    ) THEN '✅ Has assignment - should be accessible'
    ELSE '⚠️ No assignment'
  END as accessibility
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.order_number = 'AMO000015'
LIMIT 1;

