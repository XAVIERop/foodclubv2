-- Check all cafes' order type restrictions and current availability
-- Shows timing windows, enabled flags, and whether each order type is currently available

WITH time_check AS (
  SELECT 
    NOW() AT TIME ZONE 'Asia/Kolkata' as ist_now,
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes
)
SELECT 
  c.id,
  c.name,
  c.location_scope,
  
  -- Overall Status
  c.accepting_orders as overall_accepting,
  
  -- Delivery Status
  c.delivery_enabled,
  c.accept_delivery_orders as delivery_accept_flag,
  c.delivery_start_time,
  c.delivery_end_time,
  c.delivery_crosses_midnight,
  CASE 
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '24/7'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN 'Not Set'
    ELSE c.delivery_start_time::text || ' - ' || c.delivery_end_time::text
  END as delivery_window,
  CASE 
    WHEN c.delivery_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false THEN '❌ Turned Off'
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '✅ Available (24/7)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '✅ Available (No Time Limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
         AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
    THEN '✅ Available Now'
    ELSE '❌ Outside Time Window'
  END as delivery_status,
  
  -- Dine-In Status
  c.dine_in_enabled,
  c.accept_table_orders as dine_in_accept_flag,
  c.dine_in_start_time,
  c.dine_in_end_time,
  CASE 
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN 'Not Set'
    ELSE c.dine_in_start_time::text || ' - ' || c.dine_in_end_time::text
  END as dine_in_window,
  CASE 
    WHEN c.dine_in_enabled = false THEN '❌ Disabled'
    WHEN c.accept_table_orders = false THEN '❌ Turned Off'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '✅ Available (No Time Limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.dine_in_start_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_start_time))
         AND 
         (EXTRACT(HOUR FROM c.dine_in_end_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_end_time))
    THEN '✅ Available Now'
    ELSE '❌ Outside Time Window'
  END as dine_in_status,
  
  -- Takeaway Status
  c.takeaway_enabled,
  CASE 
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN false
    ELSE true
  END as takeaway_accept_flag,
  c.takeaway_start_time,
  c.takeaway_end_time,
  CASE 
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN 'Not Set'
    ELSE c.takeaway_start_time::text || ' - ' || c.takeaway_end_time::text
  END as takeaway_window,
  CASE 
    WHEN c.takeaway_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ Both Delivery & Table Off'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '✅ Available (No Time Limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.takeaway_start_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_start_time))
         AND 
         (EXTRACT(HOUR FROM c.takeaway_end_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_end_time))
    THEN '✅ Available Now'
    ELSE '❌ Outside Time Window'
  END as takeaway_status,
  
  -- Current Time Info
  ct.ist_now as current_ist_time,
  ct.current_minutes as current_time_minutes
  
FROM cafes c
CROSS JOIN time_check ct
ORDER BY 
  c.name;

