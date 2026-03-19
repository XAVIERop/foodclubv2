-- Simplified view: Just show which cafes have which order types available RIGHT NOW
-- Easy to read summary

WITH time_check AS (
  SELECT 
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes
)
SELECT 
  c.name,
  c.location_scope,
  
  -- Overall
  CASE 
    WHEN c.accepting_orders = false THEN '❌ Closed'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ Closed'
    ELSE '✅ Open'
  END as overall_status,
  
  -- Delivery
  CASE 
    WHEN c.delivery_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false THEN '❌ Off'
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '✅ 24/7'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
         AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as delivery,
  
  -- Dine-In
  CASE 
    WHEN c.dine_in_enabled = false THEN '❌ Disabled'
    WHEN c.accept_table_orders = false THEN '❌ Off'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.dine_in_start_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_start_time))
         AND 
         (EXTRACT(HOUR FROM c.dine_in_end_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as dine_in,
  
  -- Takeaway
  CASE 
    WHEN c.takeaway_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ Both Off'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.takeaway_start_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_start_time))
         AND 
         (EXTRACT(HOUR FROM c.takeaway_end_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as takeaway,
  
  -- Timing Windows (for reference)
  COALESCE(c.delivery_start_time::text || '-' || c.delivery_end_time::text, 'Not Set') as delivery_times,
  COALESCE(c.dine_in_start_time::text || '-' || c.dine_in_end_time::text, 'Not Set') as dine_in_times,
  COALESCE(c.takeaway_start_time::text || '-' || c.takeaway_end_time::text, 'Not Set') as takeaway_times
  
FROM cafes c
CROSS JOIN time_check ct
ORDER BY 
  CASE 
    WHEN c.accepting_orders = false THEN 1
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 1
    ELSE 0
  END,
  c.name;



WITH time_check AS (
  SELECT 
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes
)
SELECT 
  c.name,
  c.location_scope,
  
  -- Overall
  CASE 
    WHEN c.accepting_orders = false THEN '❌ Closed'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ Closed'
    ELSE '✅ Open'
  END as overall_status,
  
  -- Delivery
  CASE 
    WHEN c.delivery_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false THEN '❌ Off'
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '✅ 24/7'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
         AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as delivery,
  
  -- Dine-In
  CASE 
    WHEN c.dine_in_enabled = false THEN '❌ Disabled'
    WHEN c.accept_table_orders = false THEN '❌ Off'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.dine_in_start_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_start_time))
         AND 
         (EXTRACT(HOUR FROM c.dine_in_end_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as dine_in,
  
  -- Takeaway
  CASE 
    WHEN c.takeaway_enabled = false THEN '❌ Disabled'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ Both Off'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '✅ Always'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.takeaway_start_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_start_time))
         AND 
         (EXTRACT(HOUR FROM c.takeaway_end_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_end_time))
    THEN '✅ Now'
    ELSE '❌ Closed'
  END as takeaway,
  
  -- Timing Windows (for reference)
  COALESCE(c.delivery_start_time::text || '-' || c.delivery_end_time::text, 'Not Set') as delivery_times,
  COALESCE(c.dine_in_start_time::text || '-' || c.dine_in_end_time::text, 'Not Set') as dine_in_times,
  COALESCE(c.takeaway_start_time::text || '-' || c.takeaway_end_time::text, 'Not Set') as takeaway_times
  
FROM cafes c
CROSS JOIN time_check ct
ORDER BY 
  CASE 
    WHEN c.accepting_orders = false THEN 1
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 1
    ELSE 0
  END,
  c.name;

