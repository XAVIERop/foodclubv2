-- Simple summary: Which cafes have which order types available RIGHT NOW
-- Easy to read format

SELECT 
  c.name,
  c.location_scope,
  
  -- Delivery
  CASE 
    WHEN c.delivery_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_delivery_orders = false THEN '🔴 OFF (owner turned off)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN c.delivery_crosses_midnight = true 
      AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time)
    THEN '🟢 ON'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.delivery_start_time || '-' || c.delivery_end_time || ')'
  END AS delivery,
  
  -- Dine-in
  CASE 
    WHEN c.dine_in_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_table_orders = false THEN '🔴 OFF (owner turned off)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.dine_in_start_time = '00:00:00' AND c.dine_in_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.dine_in_start_time || '-' || c.dine_in_end_time || ')'
  END AS dine_in,
  
  -- Takeaway
  CASE 
    WHEN c.takeaway_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '🔴 OFF (both toggles off)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.takeaway_start_time = '00:00:00' AND c.takeaway_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.takeaway_start_time || '-' || c.takeaway_end_time || ')'
  END AS takeaway,
  
  -- Current time for reference
  (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time AS current_time

FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;

-- Easy to read format

SELECT 
  c.name,
  c.location_scope,
  
  -- Delivery
  CASE 
    WHEN c.delivery_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_delivery_orders = false THEN '🔴 OFF (owner turned off)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN c.delivery_crosses_midnight = true 
      AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time)
    THEN '🟢 ON'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.delivery_start_time || '-' || c.delivery_end_time || ')'
  END AS delivery,
  
  -- Dine-in
  CASE 
    WHEN c.dine_in_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_table_orders = false THEN '🔴 OFF (owner turned off)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.dine_in_start_time = '00:00:00' AND c.dine_in_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.dine_in_start_time || '-' || c.dine_in_end_time || ')'
  END AS dine_in,
  
  -- Takeaway
  CASE 
    WHEN c.takeaway_enabled = false THEN '🔴 OFF (disabled)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '🔴 OFF (both toggles off)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '🟢 ON (no timing)'
    WHEN c.takeaway_start_time = '00:00:00' AND c.takeaway_end_time >= '23:59:59' THEN '🟢 ON (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time 
    THEN '🟢 ON'
    ELSE '🔴 OFF (outside hours: ' || c.takeaway_start_time || '-' || c.takeaway_end_time || ')'
  END AS takeaway,
  
  -- Current time for reference
  (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time AS current_time

FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;











