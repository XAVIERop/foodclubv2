-- =====================================================
-- CHECK CURRENT RIDERS IN SYSTEM
-- =====================================================
-- Run this in Supabase SQL Editor to see all riders
-- =====================================================

-- Summary Count
SELECT 
  '📊 RIDER SUMMARY' as info,
  COUNT(*) as total_riders,
  COUNT(*) FILTER (WHERE is_active = true) as active_riders,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_riders,
  COUNT(*) FILTER (WHERE status = 'available') as available_riders,
  COUNT(*) FILTER (WHERE status = 'busy') as busy_riders,
  COUNT(*) FILTER (WHERE status = 'offline') as offline_riders
FROM public.delivery_riders;

-- Detailed List of All Riders
SELECT 
  '👤 RIDER DETAILS' as info,
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active,
  total_deliveries,
  ROUND(total_earnings::numeric, 2) as total_earnings,
  CASE 
    WHEN current_latitude IS NOT NULL AND current_longitude IS NOT NULL 
    THEN '📍 Has Location'
    ELSE '❌ No Location'
  END as location_status,
  created_at::date as registered_date
FROM public.delivery_riders
ORDER BY 
  is_active DESC,
  status,
  created_at DESC;

-- Active Riders Only (Ready for Assignment)
SELECT 
  '✅ ACTIVE RIDERS' as info,
  full_name,
  phone,
  vehicle_type,
  status,
  total_deliveries,
  ROUND(total_earnings::numeric, 2) as total_earnings
FROM public.delivery_riders
WHERE is_active = true
ORDER BY 
  CASE status
    WHEN 'available' THEN 1
    WHEN 'busy' THEN 2
    WHEN 'offline' THEN 3
  END,
  full_name;


