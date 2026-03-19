-- =====================================================
-- CHECK ASSIGNMENT DETAILS FOR AMOR ORDERS
-- =====================================================
-- This will show if assignments were created and why they might not be visible
-- =====================================================

-- Check all confirmed orders from Amor and their assignments
SELECT 
  o.id as order_id,
  o.order_number,
  o.status as order_status,
  o.delivery_rider_id,
  o.created_at as order_created,
  c.name as cafe_name,
  c.location_scope,
  da.id as assignment_id,
  da.status as assignment_status,
  da.rider_id as assigned_rider_id,
  dr.full_name as rider_name,
  dr.status as rider_status,
  dr.user_id as rider_user_id,
  CASE 
    WHEN da.id IS NULL THEN '❌ No assignment created'
    WHEN dr.user_id IS NULL THEN '⚠️ Assignment exists but rider has no auth account'
    WHEN dr.user_id != (SELECT id FROM auth.users WHERE id = dr.user_id LIMIT 1) THEN '⚠️ Rider user_id mismatch'
    ELSE '✅ Assignment exists and rider is linked'
  END as diagnosis
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_assignments da ON da.order_id = o.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE LOWER(c.name) LIKE '%amor%'
  AND o.status = 'confirmed'
ORDER BY o.created_at DESC;

-- Check if assignments exist but rider_id doesn't match logged-in rider
SELECT 
  'Rider Portal Visibility Check' as check_type,
  da.id as assignment_id,
  da.rider_id,
  dr.full_name as assigned_rider,
  dr.user_id as rider_user_id,
  dr.status as rider_status,
  o.order_number,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ Rider has no user_id - cannot login to portal'
    ELSE '✅ Rider can login'
  END as portal_access
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE LOWER(c.name) LIKE '%amor%'
  AND o.status = 'confirmed'
ORDER BY da.assigned_at DESC;

-- Check which rider is logged in (if you're testing as Rider 2)
SELECT 
  'Current Rider Check' as check_type,
  dr.id as rider_id,
  dr.full_name,
  dr.email,
  dr.user_id,
  dr.status,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ No auth account - cannot see assignments'
    ELSE '✅ Has auth account'
  END as can_see_assignments
FROM public.delivery_riders dr
WHERE dr.email = 'rider2@mujfoodclub.in'
  OR dr.full_name = 'Rider 2';

