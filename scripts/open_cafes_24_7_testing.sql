-- Open all cafes with 24/7 timing for testing
-- Simple version to avoid SQL syntax issues

UPDATE cafes
SET 
    is_active = true,
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    delivery_start_time = TIME '00:00:00',
    delivery_end_time = TIME '23:59:59',
    delivery_crosses_midnight = false,
    dine_in_start_time = TIME '00:00:00',
    dine_in_end_time = TIME '23:59:59',
    takeaway_start_time = TIME '00:00:00',
    takeaway_end_time = TIME '23:59:59',
    updated_at = NOW()
WHERE is_active = true;

-- Verify
SELECT name, accepting_orders, accept_delivery_orders, accept_table_orders
FROM cafes
WHERE is_active = true
LIMIT 5;

-- Simple version to avoid SQL syntax issues

UPDATE cafes
SET 
    is_active = true,
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    delivery_start_time = TIME '00:00:00',
    delivery_end_time = TIME '23:59:59',
    delivery_crosses_midnight = false,
    dine_in_start_time = TIME '00:00:00',
    dine_in_end_time = TIME '23:59:59',
    takeaway_start_time = TIME '00:00:00',
    takeaway_end_time = TIME '23:59:59',
    updated_at = NOW()
WHERE is_active = true;

-- Verify
SELECT name, accepting_orders, accept_delivery_orders, accept_table_orders
FROM cafes
WHERE is_active = true
LIMIT 5;











