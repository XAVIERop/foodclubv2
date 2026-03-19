-- Find cafes that have restrictions (order types showing "Not Available")
-- This helps identify which cafes might be confusing customers

SELECT 
  name,
  location_scope,
  delivery_status,
  dine_in_status,
  takeaway_status,
  delivery_reason,
  dine_in_reason,
  takeaway_reason
FROM (
  SELECT 
    c.name,
    c.location_scope,
    
    -- Show what's restricted
    CASE 
      WHEN c.delivery_enabled = false OR c.accept_delivery_orders = false 
        OR ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.delivery_end_time)
        AND NOT (c.delivery_crosses_midnight = true 
          AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time))
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS delivery_status,
    
    CASE 
      WHEN c.dine_in_enabled = false OR c.accept_table_orders = false 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.dine_in_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.dine_in_end_time
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS dine_in_status,
    
    CASE 
      WHEN c.takeaway_enabled = false 
        OR (c.accept_delivery_orders = false AND c.accept_table_orders = false)
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.takeaway_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.takeaway_end_time
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS takeaway_status,
    
    -- Show reason for restriction
    CASE 
      WHEN c.delivery_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_delivery_orders = false THEN 'Owner toggle OFF'
      WHEN c.delivery_start_time IS NOT NULL AND c.delivery_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time)
        AND NOT (c.delivery_crosses_midnight = true 
          AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time))
      THEN 'Outside time window (' || c.delivery_start_time || ' - ' || c.delivery_end_time || ')'
      ELSE 'Available'
    END AS delivery_reason,
    
    CASE 
      WHEN c.dine_in_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_table_orders = false THEN 'Owner toggle OFF'
      WHEN c.dine_in_start_time IS NOT NULL AND c.dine_in_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time)
      THEN 'Outside time window (' || c.dine_in_start_time || ' - ' || c.dine_in_end_time || ')'
      ELSE 'Available'
    END AS dine_in_reason,
    
    CASE 
      WHEN c.takeaway_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 'Both toggles OFF'
      WHEN c.takeaway_start_time IS NOT NULL AND c.takeaway_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time)
      THEN 'Outside time window (' || c.takeaway_start_time || ' - ' || c.takeaway_end_time || ')'
      ELSE 'Available'
    END AS takeaway_reason

  FROM public.cafes c
  WHERE c.is_active = true
) AS cafe_status
ORDER BY 
  CASE 
    WHEN delivery_status LIKE '❌%' OR dine_in_status LIKE '❌%' OR takeaway_status LIKE '❌%' 
    THEN 0 
    ELSE 1 
  END,
  name;



SELECT 
  name,
  location_scope,
  delivery_status,
  dine_in_status,
  takeaway_status,
  delivery_reason,
  dine_in_reason,
  takeaway_reason
FROM (
  SELECT 
    c.name,
    c.location_scope,
    
    -- Show what's restricted
    CASE 
      WHEN c.delivery_enabled = false OR c.accept_delivery_orders = false 
        OR ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.delivery_end_time)
        AND NOT (c.delivery_crosses_midnight = true 
          AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time))
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS delivery_status,
    
    CASE 
      WHEN c.dine_in_enabled = false OR c.accept_table_orders = false 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.dine_in_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.dine_in_end_time
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS dine_in_status,
    
    CASE 
      WHEN c.takeaway_enabled = false 
        OR (c.accept_delivery_orders = false AND c.accept_table_orders = false)
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time < c.takeaway_start_time 
        OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time > c.takeaway_end_time
      THEN '❌ RESTRICTED'
      ELSE '✅ AVAILABLE'
    END AS takeaway_status,
    
    -- Show reason for restriction
    CASE 
      WHEN c.delivery_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_delivery_orders = false THEN 'Owner toggle OFF'
      WHEN c.delivery_start_time IS NOT NULL AND c.delivery_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time)
        AND NOT (c.delivery_crosses_midnight = true 
          AND ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.delivery_start_time 
            OR (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.delivery_end_time))
      THEN 'Outside time window (' || c.delivery_start_time || ' - ' || c.delivery_end_time || ')'
      ELSE 'Available'
    END AS delivery_reason,
    
    CASE 
      WHEN c.dine_in_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_table_orders = false THEN 'Owner toggle OFF'
      WHEN c.dine_in_start_time IS NOT NULL AND c.dine_in_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.dine_in_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.dine_in_end_time)
      THEN 'Outside time window (' || c.dine_in_start_time || ' - ' || c.dine_in_end_time || ')'
      ELSE 'Available'
    END AS dine_in_reason,
    
    CASE 
      WHEN c.takeaway_enabled = false THEN 'Master switch OFF'
      WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN 'Both toggles OFF'
      WHEN c.takeaway_start_time IS NOT NULL AND c.takeaway_end_time IS NOT NULL 
        AND NOT ((CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time >= c.takeaway_start_time 
          AND (CURRENT_TIME AT TIME ZONE 'Asia/Kolkata')::time <= c.takeaway_end_time)
      THEN 'Outside time window (' || c.takeaway_start_time || ' - ' || c.takeaway_end_time || ')'
      ELSE 'Available'
    END AS takeaway_reason

  FROM public.cafes c
  WHERE c.is_active = true
) AS cafe_status
ORDER BY 
  CASE 
    WHEN delivery_status LIKE '❌%' OR dine_in_status LIKE '❌%' OR takeaway_status LIKE '❌%' 
    THEN 0 
    ELSE 1 
  END,
  name;

