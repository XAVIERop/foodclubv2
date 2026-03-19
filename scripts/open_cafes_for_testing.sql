-- Temporarily open cafes for testing loyalty points
-- This bypasses timing restrictions for testing purposes

-- Option 1: Open ALL cafes (for testing)
UPDATE cafes
SET 
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    updated_at = NOW()
WHERE is_active = true;

-- Option 2: Open specific cafe (replace with cafe name)
-- UPDATE cafes
-- SET 
--     accepting_orders = true,
--     accept_delivery_orders = true,
--     accept_table_orders = true,
--     updated_at = NOW()
-- WHERE name ILIKE '%kokoro%' OR name ILIKE '%koko%ro%';

-- Verify cafes are open
SELECT 
    name,
    location_scope,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_start_time,
    delivery_end_time,
    '✅ Open for testing' as status
FROM cafes
WHERE is_active = true
ORDER BY name
LIMIT 10;

-- This bypasses timing restrictions for testing purposes

-- Option 1: Open ALL cafes (for testing)
UPDATE cafes
SET 
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    updated_at = NOW()
WHERE is_active = true;

-- Option 2: Open specific cafe (replace with cafe name)
-- UPDATE cafes
-- SET 
--     accepting_orders = true,
--     accept_delivery_orders = true,
--     accept_table_orders = true,
--     updated_at = NOW()
-- WHERE name ILIKE '%kokoro%' OR name ILIKE '%koko%ro%';

-- Verify cafes are open
SELECT 
    name,
    location_scope,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_start_time,
    delivery_end_time,
    '✅ Open for testing' as status
FROM cafes
WHERE is_active = true
ORDER BY name
LIMIT 10;











