-- Fix Banna's Chowki to be available for testing
-- This ensures all flags are set correctly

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
    
    -- Timing windows (24/7 for testing)
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    
    dine_in_start_time = '00:00:00',
    dine_in_end_time = '23:59:59',
    
    takeaway_start_time = '00:00:00',
    takeaway_end_time = '23:59:59',
    
    updated_at = NOW()
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki'
   OR name ILIKE '%banna%';

-- Verify the fix
SELECT 
    name,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    dine_in_enabled,
    takeaway_enabled,
    delivery_start_time,
    delivery_end_time,
    '✅ Fixed - Should be available' as status
FROM cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- This ensures all flags are set correctly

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
    
    -- Timing windows (24/7 for testing)
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    
    dine_in_start_time = '00:00:00',
    dine_in_end_time = '23:59:59',
    
    takeaway_start_time = '00:00:00',
    takeaway_end_time = '23:59:59',
    
    updated_at = NOW()
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki'
   OR name ILIKE '%banna%';

-- Verify the fix
SELECT 
    name,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    dine_in_enabled,
    takeaway_enabled,
    delivery_start_time,
    delivery_end_time,
    '✅ Fixed - Should be available' as status
FROM cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';











