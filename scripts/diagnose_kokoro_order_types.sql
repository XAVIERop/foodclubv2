-- Diagnose why Koko'ro shows "Not Available" for all order types
-- Current time: 2026-01-29 04:34:55 IST

-- Check Koko'ro's current status
SELECT 
  c.name,
  c.accepting_orders,
  c.accept_delivery_orders,
  c.accept_table_orders,
  c.delivery_enabled,
  c.dine_in_enabled,
  c.takeaway_enabled,
  c.delivery_start_time,
  c.delivery_end_time,
  c.delivery_crosses_midnight,
  c.dine_in_start_time,
  c.dine_in_end_time,
  c.takeaway_start_time,
  c.takeaway_end_time,
  -- Current IST time
  NOW() AT TIME ZONE 'Asia/Kolkata' as current_ist_time,
  -- Parse times to minutes for comparison
  EXTRACT(HOUR FROM (c.delivery_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_start_time::time)) as delivery_start_minutes,
  EXTRACT(HOUR FROM (c.delivery_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_end_time::time)) as delivery_end_minutes,
  EXTRACT(HOUR FROM (c.dine_in_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_start_time::time)) as dine_in_start_minutes,
  EXTRACT(HOUR FROM (c.dine_in_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_end_time::time)) as dine_in_end_minutes,
  EXTRACT(HOUR FROM (c.takeaway_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_start_time::time)) as takeaway_start_minutes,
  EXTRACT(HOUR FROM (c.takeaway_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_end_time::time)) as takeaway_end_minutes,
  -- Current time in minutes
  EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes,
  -- Check if in window
  CASE 
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN '24/7 - Always Open'
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.delivery_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_start_time::time))
         AND EXTRACT(HOUR FROM (c.delivery_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as delivery_time_status,
  CASE 
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.dine_in_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_start_time::time))
         AND EXTRACT(HOUR FROM (c.dine_in_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as dine_in_time_status,
  CASE 
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.takeaway_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_start_time::time))
         AND EXTRACT(HOUR FROM (c.takeaway_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as takeaway_time_status
FROM cafes c
WHERE c.name ILIKE '%kokoro%' OR c.name ILIKE '%koko%ro%';

-- Current time: 2026-01-29 04:34:55 IST

-- Check Koko'ro's current status
SELECT 
  c.name,
  c.accepting_orders,
  c.accept_delivery_orders,
  c.accept_table_orders,
  c.delivery_enabled,
  c.dine_in_enabled,
  c.takeaway_enabled,
  c.delivery_start_time,
  c.delivery_end_time,
  c.delivery_crosses_midnight,
  c.dine_in_start_time,
  c.dine_in_end_time,
  c.takeaway_start_time,
  c.takeaway_end_time,
  -- Current IST time
  NOW() AT TIME ZONE 'Asia/Kolkata' as current_ist_time,
  -- Parse times to minutes for comparison
  EXTRACT(HOUR FROM (c.delivery_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_start_time::time)) as delivery_start_minutes,
  EXTRACT(HOUR FROM (c.delivery_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_end_time::time)) as delivery_end_minutes,
  EXTRACT(HOUR FROM (c.dine_in_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_start_time::time)) as dine_in_start_minutes,
  EXTRACT(HOUR FROM (c.dine_in_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_end_time::time)) as dine_in_end_minutes,
  EXTRACT(HOUR FROM (c.takeaway_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_start_time::time)) as takeaway_start_minutes,
  EXTRACT(HOUR FROM (c.takeaway_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_end_time::time)) as takeaway_end_minutes,
  -- Current time in minutes
  EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes,
  -- Check if in window
  CASE 
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN '24/7 - Always Open'
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.delivery_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_start_time::time))
         AND EXTRACT(HOUR FROM (c.delivery_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.delivery_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as delivery_time_status,
  CASE 
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.dine_in_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_start_time::time))
         AND EXTRACT(HOUR FROM (c.dine_in_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.dine_in_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as dine_in_time_status,
  CASE 
    WHEN EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) 
         BETWEEN EXTRACT(HOUR FROM (c.takeaway_start_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_start_time::time))
         AND EXTRACT(HOUR FROM (c.takeaway_end_time::time)) * 60 + EXTRACT(MINUTE FROM (c.takeaway_end_time::time))
    THEN 'In Window'
    ELSE 'Outside Window'
  END as takeaway_time_status
FROM cafes c
WHERE c.name ILIKE '%kokoro%' OR c.name ILIKE '%koko%ro%';











