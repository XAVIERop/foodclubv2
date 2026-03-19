-- Simple script to open cafes for testing
-- Run this first, then refresh browser

UPDATE cafes
SET accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    delivery_start_time = TIME '00:00:00',
    delivery_end_time = TIME '23:59:59',
    dine_in_start_time = TIME '00:00:00',
    dine_in_end_time = TIME '23:59:59',
    takeaway_start_time = TIME '00:00:00',
    takeaway_end_time = TIME '23:59:59'
WHERE is_active = true;

-- Run this first, then refresh browser

UPDATE cafes
SET accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    delivery_start_time = TIME '00:00:00',
    delivery_end_time = TIME '23:59:59',
    dine_in_start_time = TIME '00:00:00',
    dine_in_end_time = TIME '23:59:59',
    takeaway_start_time = TIME '00:00:00',
    takeaway_end_time = TIME '23:59:59'
WHERE is_active = true;











