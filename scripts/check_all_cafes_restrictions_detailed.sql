-- Detailed view: All restrictions with timing windows and flags
-- Shows everything that affects order type availability

WITH time_check AS (
  SELECT 
    NOW() AT TIME ZONE 'Asia/Kolkata' as ist_now,
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes
)
SELECT 
  c.name,
  c.location_scope,
  
  -- ========== OVERALL STATUS ==========
  c.accepting_orders as "Overall Accepting Orders",
  
  -- ========== DELIVERY RESTRICTIONS ==========
  c.delivery_enabled as "Delivery Enabled",
  c.accept_delivery_orders as "Accept Delivery Orders",
  c.delivery_start_time as "Delivery Start",
  c.delivery_end_time as "Delivery End",
  c.delivery_crosses_midnight as "Delivery Crosses Midnight",
  CASE 
    WHEN c.delivery_enabled = false THEN '❌ DISABLED (delivery_enabled = false)'
    WHEN c.accept_delivery_orders = false THEN '❌ TURNED OFF (accept_delivery_orders = false)'
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '✅ AVAILABLE (24/7)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
         AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.delivery_start_time::text || ' - ' || c.delivery_end_time::text || ')'
  END as "Delivery Status",
  
  -- ========== DINE-IN RESTRICTIONS ==========
  c.dine_in_enabled as "Dine-In Enabled",
  c.accept_table_orders as "Accept Table Orders",
  c.dine_in_start_time as "Dine-In Start",
  c.dine_in_end_time as "Dine-In End",
  CASE 
    WHEN c.dine_in_enabled = false THEN '❌ DISABLED (dine_in_enabled = false)'
    WHEN c.accept_table_orders = false THEN '❌ TURNED OFF (accept_table_orders = false)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.dine_in_start_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_start_time))
         AND 
         (EXTRACT(HOUR FROM c.dine_in_end_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.dine_in_start_time::text || ' - ' || c.dine_in_end_time::text || ')'
  END as "Dine-In Status",
  
  -- ========== TAKEAWAY RESTRICTIONS ==========
  c.takeaway_enabled as "Takeaway Enabled",
  CASE 
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN false
    ELSE true
  END as "Takeaway Accept Flag",
  c.takeaway_start_time as "Takeaway Start",
  c.takeaway_end_time as "Takeaway End",
  CASE 
    WHEN c.takeaway_enabled = false THEN '❌ DISABLED (takeaway_enabled = false)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ BOTH OFF (delivery + table orders disabled)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.takeaway_start_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_start_time))
         AND 
         (EXTRACT(HOUR FROM c.takeaway_end_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.takeaway_start_time::text || ' - ' || c.takeaway_end_time::text || ')'
  END as "Takeaway Status",
  
  -- ========== CURRENT TIME ==========
  ct.ist_now as "Current IST Time"
  
FROM cafes c
CROSS JOIN time_check ct
ORDER BY c.name;



WITH time_check AS (
  SELECT 
    NOW() AT TIME ZONE 'Asia/Kolkata' as ist_now,
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes
)
SELECT 
  c.name,
  c.location_scope,
  
  -- ========== OVERALL STATUS ==========
  c.accepting_orders as "Overall Accepting Orders",
  
  -- ========== DELIVERY RESTRICTIONS ==========
  c.delivery_enabled as "Delivery Enabled",
  c.accept_delivery_orders as "Accept Delivery Orders",
  c.delivery_start_time as "Delivery Start",
  c.delivery_end_time as "Delivery End",
  c.delivery_crosses_midnight as "Delivery Crosses Midnight",
  CASE 
    WHEN c.delivery_enabled = false THEN '❌ DISABLED (delivery_enabled = false)'
    WHEN c.accept_delivery_orders = false THEN '❌ TURNED OFF (accept_delivery_orders = false)'
    WHEN c.delivery_start_time = '00:00:00'::time AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
    THEN '✅ AVAILABLE (24/7)'
    WHEN c.delivery_start_time IS NULL OR c.delivery_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
         AND 
         (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.delivery_start_time::text || ' - ' || c.delivery_end_time::text || ')'
  END as "Delivery Status",
  
  -- ========== DINE-IN RESTRICTIONS ==========
  c.dine_in_enabled as "Dine-In Enabled",
  c.accept_table_orders as "Accept Table Orders",
  c.dine_in_start_time as "Dine-In Start",
  c.dine_in_end_time as "Dine-In End",
  CASE 
    WHEN c.dine_in_enabled = false THEN '❌ DISABLED (dine_in_enabled = false)'
    WHEN c.accept_table_orders = false THEN '❌ TURNED OFF (accept_table_orders = false)'
    WHEN c.dine_in_start_time IS NULL OR c.dine_in_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.dine_in_start_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_start_time))
         AND 
         (EXTRACT(HOUR FROM c.dine_in_end_time) * 60 + EXTRACT(MINUTE FROM c.dine_in_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.dine_in_start_time::text || ' - ' || c.dine_in_end_time::text || ')'
  END as "Dine-In Status",
  
  -- ========== TAKEAWAY RESTRICTIONS ==========
  c.takeaway_enabled as "Takeaway Enabled",
  CASE 
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN false
    ELSE true
  END as "Takeaway Accept Flag",
  c.takeaway_start_time as "Takeaway Start",
  c.takeaway_end_time as "Takeaway End",
  CASE 
    WHEN c.takeaway_enabled = false THEN '❌ DISABLED (takeaway_enabled = false)'
    WHEN c.accept_delivery_orders = false AND c.accept_table_orders = false THEN '❌ BOTH OFF (delivery + table orders disabled)'
    WHEN c.takeaway_start_time IS NULL OR c.takeaway_end_time IS NULL THEN '✅ AVAILABLE (No time limit)'
    WHEN ct.current_minutes BETWEEN 
         (EXTRACT(HOUR FROM c.takeaway_start_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_start_time))
         AND 
         (EXTRACT(HOUR FROM c.takeaway_end_time) * 60 + EXTRACT(MINUTE FROM c.takeaway_end_time))
    THEN '✅ AVAILABLE NOW'
    ELSE '❌ OUTSIDE TIME WINDOW (Current: ' || 
         LPAD(EXTRACT(HOUR FROM ct.ist_now)::text, 2, '0') || ':' || 
         LPAD(EXTRACT(MINUTE FROM ct.ist_now)::text, 2, '0') || 
         ', Window: ' || c.takeaway_start_time::text || ' - ' || c.takeaway_end_time::text || ')'
  END as "Takeaway Status",
  
  -- ========== CURRENT TIME ==========
  ct.ist_now as "Current IST Time"
  
FROM cafes c
CROSS JOIN time_check ct
ORDER BY c.name;

