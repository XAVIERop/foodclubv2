-- Fix ALL cafes to be available for testing
-- This ensures all flags are set correctly and bypasses timing restrictions

UPDATE cafes
SET 
    -- Overall status
    is_active = true,
    accepting_orders = true,
    
    -- Order type acceptance flags
    accept_delivery_orders = true,
    accept_table_orders = true,
    
    -- Order type enabled flags
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    
    -- Set 24/7 timing for testing (bypasses all timing restrictions)
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    
    dine_in_start_time = '00:00:00',
    dine_in_end_time = '23:59:59',
    
    takeaway_start_time = '00:00:00',
    takeaway_end_time = '23:59:59',
    
    updated_at = NOW()
WHERE is_active = true;

-- Verify all cafes are open
SELECT 
    name,
    location_scope,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    dine_in_enabled,
    takeaway_enabled,
    delivery_start_time,
    delivery_end_time,
    CASE 
        WHEN accepting_orders = true 
         AND accept_delivery_orders = true 
         AND accept_table_orders = true
         AND delivery_enabled = true
         AND dine_in_enabled = true
         AND takeaway_enabled = true
         AND delivery_start_time = '00:00:00'
         AND delivery_end_time = '23:59:59'
        THEN '✅ Ready for testing'
        ELSE '❌ Still has issues'
    END as status
FROM cafes
WHERE is_active = true
ORDER BY name;

-- This ensures all flags are set correctly and bypasses timing restrictions

UPDATE cafes
SET 
    -- Overall status
    is_active = true,
    accepting_orders = true,
    
    -- Order type acceptance flags
    accept_delivery_orders = true,
    accept_table_orders = true,
    
    -- Order type enabled flags
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    
    -- Set 24/7 timing for testing (bypasses all timing restrictions)
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    
    dine_in_start_time = '00:00:00',
    dine_in_end_time = '23:59:59',
    
    takeaway_start_time = '00:00:00',
    takeaway_end_time = '23:59:59',
    
    updated_at = NOW()
WHERE is_active = true;

-- Verify all cafes are open
SELECT 
    name,
    location_scope,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    dine_in_enabled,
    takeaway_enabled,
    delivery_start_time,
    delivery_end_time,
    CASE 
        WHEN accepting_orders = true 
         AND accept_delivery_orders = true 
         AND accept_table_orders = true
         AND delivery_enabled = true
         AND dine_in_enabled = true
         AND takeaway_enabled = true
         AND delivery_start_time = '00:00:00'
         AND delivery_end_time = '23:59:59'
        THEN '✅ Ready for testing'
        ELSE '❌ Still has issues'
    END as status
FROM cafes
WHERE is_active = true
ORDER BY name;











