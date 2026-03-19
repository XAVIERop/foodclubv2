-- =====================================================
-- CHECK RIDER ASSIGNMENTS
-- =====================================================
-- Shows which assignments belong to which rider
-- =====================================================

-- Check all assignments for both riders
SELECT 
  dr.full_name as rider_name,
  dr.email,
  dr.status as rider_status,
  dr.user_id,
  COUNT(da.id) as total_assignments,
  COUNT(da.id) FILTER (WHERE da.status = 'assigned') as pending_assignments,
  COUNT(da.id) FILTER (WHERE da.status IN ('accepted', 'picked_up', 'in_transit')) as active_assignments,
  COUNT(da.id) FILTER (WHERE da.status = 'delivered') as completed_assignments
FROM public.delivery_riders dr
LEFT JOIN public.delivery_assignments da ON da.rider_id = dr.id
WHERE dr.is_active = true
GROUP BY dr.id, dr.full_name, dr.email, dr.status, dr.user_id
ORDER BY dr.full_name;

-- Check specific assignment details
SELECT 
  da.id as assignment_id,
  da.status,
  da.assigned_at,
  dr.full_name as assigned_to,
  dr.email as rider_email,
  dr.user_id as rider_user_id,
  o.order_number,
  c.name as cafe_name,
  CASE 
    WHEN dr.user_id IS NULL THEN '❌ Cannot login - no auth account'
    ELSE '✅ Can login to portal'
  END as portal_access
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE o.status = 'confirmed'
  AND LOWER(c.name) LIKE '%amor%'
ORDER BY da.assigned_at DESC;

-- Check why Rider 2 wasn't selected (distance comparison)
SELECT 
  'Distance Comparison' as check_type,
  dr.full_name,
  dr.status,
  dr.current_latitude,
  dr.current_longitude,
  c.name as cafe_name,
  c.latitude as cafe_lat,
  c.longitude as cafe_lng,
  -- Calculate distance (simplified - using basic formula)
  SQRT(
    POW(69.1 * (dr.current_latitude - c.latitude), 2) +
    POW(69.1 * (dr.current_longitude - c.longitude) * COS(dr.current_latitude / 57.3), 2)
  ) as distance_miles
FROM public.delivery_riders dr
CROSS JOIN public.cafes c
WHERE dr.is_active = true
  AND dr.status = 'available'
  AND LOWER(c.name) LIKE '%amor%'
  AND dr.current_latitude IS NOT NULL
  AND dr.current_longitude IS NOT NULL
  AND c.latitude IS NOT NULL
  AND c.longitude IS NOT NULL
ORDER BY distance_miles;

