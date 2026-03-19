-- Check all cafes and their order type availability status
-- Shows all flags, timings, and current availability

SELECT 
  c.id,
  c.name,
  c.is_active,
  
  -- Manual POS toggles
  c.accept_delivery_orders AS delivery_toggle,
  c.accept_table_orders AS table_toggle,
  
  -- Master enabled flags
  c.delivery_enabled,
  c.dine_in_enabled,
  c.takeaway_enabled,
  
  -- Delivery timings
  c.delivery_start_time,
  c.delivery_end_time,
  c.delivery_crosses_midnight AS delivery_crosses_midnight,
  
  -- Dine-in timings
  c.dine_in_start_time,
  c.dine_in_end_time,
  
  -- Takeaway timings
  c.takeaway_start_time,
  c.takeaway_end_time,
  
  -- Current IST time for reference
  CURRENT_TIME AT TIME ZONE 'Asia/Kolkata' AS current_ist_time,
  
  -- Calculate if delivery would be available NOW
  CASE 
    WHEN c.delivery_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_delivery_orders = false THEN 'DISABLED (owner toggle off)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN c.delivery_crosses_midnight = true THEN 
      CASE 
        WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
        THEN 'AVAILABLE (in time window)'
        ELSE 'NOT AVAILABLE (outside time window)'
      END
    ELSE
      CASE 
        WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
        THEN 'AVAILABLE (in time window)'
        ELSE 'NOT AVAILABLE (outside time window)'
      END
  END AS delivery_status,
  
  -- Calculate if dine-in would be available NOW
  CASE 
    WHEN c.dine_in_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_table_orders = false THEN 'DISABLED (owner toggle off)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.dine_in_start_time = '00:00:00' AND c.dine_in_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time 
    THEN 'AVAILABLE (in time window)'
    ELSE 'NOT AVAILABLE (outside time window)'
  END AS dine_in_status,
  
  -- Calculate if takeaway would be available NOW
  CASE 
    WHEN c.takeaway_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 'DISABLED (both toggles off)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.takeaway_start_time = '00:00:00' AND c.takeaway_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time 
    THEN 'AVAILABLE (in time window)'
    ELSE 'NOT AVAILABLE (outside time window)'
  END AS takeaway_status

FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;

-- Shows all flags, timings, and current availability

SELECT 
  c.id,
  c.name,
  c.is_active,
  
  -- Manual POS toggles
  c.accept_delivery_orders AS delivery_toggle,
  c.accept_table_orders AS table_toggle,
  
  -- Master enabled flags
  c.delivery_enabled,
  c.dine_in_enabled,
  c.takeaway_enabled,
  
  -- Delivery timings
  c.delivery_start_time,
  c.delivery_end_time,
  c.delivery_crosses_midnight AS delivery_crosses_midnight,
  
  -- Dine-in timings
  c.dine_in_start_time,
  c.dine_in_end_time,
  
  -- Takeaway timings
  c.takeaway_start_time,
  c.takeaway_end_time,
  
  -- Current IST time for reference
  CURRENT_TIME AT TIME ZONE 'Asia/Kolkata' AS current_ist_time,
  
  -- Calculate if delivery would be available NOW
  CASE 
    WHEN c.delivery_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_delivery_orders = false THEN 'DISABLED (owner toggle off)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.delivery_start_time = '00:00:00' AND c.delivery_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN c.delivery_crosses_midnight = true THEN 
      CASE 
        WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
        THEN 'AVAILABLE (in time window)'
        ELSE 'NOT AVAILABLE (outside time window)'
      END
    ELSE
      CASE 
        WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time 
        THEN 'AVAILABLE (in time window)'
        ELSE 'NOT AVAILABLE (outside time window)'
      END
  END AS delivery_status,
  
  -- Calculate if dine-in would be available NOW
  CASE 
    WHEN c.dine_in_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_table_orders = false THEN 'DISABLED (owner toggle off)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.dine_in_start_time = '00:00:00' AND c.dine_in_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time 
    THEN 'AVAILABLE (in time window)'
    ELSE 'NOT AVAILABLE (outside time window)'
  END AS dine_in_status,
  
  -- Calculate if takeaway would be available NOW
  CASE 
    WHEN c.takeaway_enabled = false THEN 'DISABLED (master switch off)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 'DISABLED (both toggles off)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN 'AVAILABLE (no timing restriction)'
    WHEN c.takeaway_start_time = '00:00:00' AND c.takeaway_end_time >= '23:59:59' THEN 'AVAILABLE (24/7)'
    WHEN (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
      AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time 
    THEN 'AVAILABLE (in time window)'
    ELSE 'NOT AVAILABLE (outside time window)'
  END AS takeaway_status

FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;











