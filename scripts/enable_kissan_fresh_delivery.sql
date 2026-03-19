-- =====================================================
-- ENABLE DELIVERY FOR KISSAN FRESH
-- =====================================================
-- This script enables delivery orders for Kissan Fresh
-- with timing window: 9 AM to 9 PM (no midnight crossing)
-- =====================================================

-- Enable delivery for Kissan Fresh
UPDATE public.cafes
SET 
  accept_delivery_orders = TRUE,
  delivery_enabled = TRUE,
  delivery_start_time = '09:00:00',  -- 9 AM
  delivery_end_time = '21:00:00',     -- 9 PM
  delivery_crosses_midnight = FALSE,
  accepting_orders = TRUE,  -- Set to true since delivery is enabled
  updated_at = NOW()
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

-- Verify the update
SELECT 
  '=== DELIVERY STATUS ===' as section,
  name,
  slug,
  is_active,
  accepting_orders,
  accept_delivery_orders as delivery_toggle,
  delivery_enabled as delivery_master_switch,
  delivery_start_time,
  delivery_end_time,
  delivery_crosses_midnight,
  CASE 
    WHEN accept_delivery_orders = true AND delivery_enabled = true THEN '✅ Delivery Enabled'
    WHEN accept_delivery_orders = false THEN '❌ Delivery Toggle Off'
    WHEN delivery_enabled = false THEN '❌ Delivery Master Switch Off'
    ELSE '❓ Unknown Status'
  END as delivery_status
FROM public.cafes
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

-- Show current IST time for reference
SELECT 
  '=== CURRENT TIME (IST) ===' as section,
  CURRENT_TIME AT TIME ZONE 'Asia/Kolkata' as current_ist_time,
  CASE 
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= '09:00:00'::time 
     AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= '21:00:00'::time 
    THEN '✅ Within Delivery Window (9 AM - 9 PM)'
    ELSE '❌ Outside Delivery Window'
  END as time_status;

