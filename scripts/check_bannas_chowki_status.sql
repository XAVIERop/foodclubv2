-- Check Banna's Chowki current status and restrictions
SELECT 
    c.id,
    c.name,
    c.location_scope,
    
    -- Overall flags
    c.is_active,
    c.accepting_orders,
    c.accept_delivery_orders,
    c.accept_table_orders,
    
    -- Enabled flags
    c.delivery_enabled,
    c.dine_in_enabled,
    c.takeaway_enabled,
    
    -- Timing windows
    c.delivery_start_time,
    c.delivery_end_time,
    c.delivery_crosses_midnight,
    c.dine_in_start_time,
    c.dine_in_end_time,
    c.takeaway_start_time,
    c.takeaway_end_time,
    
    -- Current IST time
    NOW() AT TIME ZONE 'Asia/Kolkata' as current_ist_time,
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes,
    
    -- Check if in delivery window
    CASE 
        WHEN c.delivery_start_time = '00:00:00'::time AND 
             (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
        THEN '24/7 - Always Open'
        WHEN c.delivery_crosses_midnight = true THEN
            CASE 
                WHEN (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) >= 
                     (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
                     OR
                     (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) <= 
                     (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
                THEN 'In Window'
                ELSE 'Outside Window'
            END
        ELSE
            CASE 
                WHEN (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) BETWEEN 
                     (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
                     AND
                     (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
                THEN 'In Window'
                ELSE 'Outside Window'
            END
    END as delivery_time_check,
    
    -- Status summary
    CASE 
        WHEN c.accepting_orders = false THEN '❌ Overall Closed'
        WHEN c.accept_delivery_orders = false THEN '❌ Delivery Turned Off'
        WHEN c.delivery_enabled = false THEN '❌ Delivery Disabled'
        WHEN c.accept_table_orders = false THEN '❌ Table Orders Turned Off'
        WHEN c.dine_in_enabled = false THEN '❌ Dine-In Disabled'
        ELSE '✅ Should be available'
    END as status_summary
    
FROM cafes c
WHERE LOWER(c.name) LIKE '%banna%chowki%' 
   OR c.slug = 'bannas-chowki'
   OR c.name ILIKE '%banna%';

SELECT 
    c.id,
    c.name,
    c.location_scope,
    
    -- Overall flags
    c.is_active,
    c.accepting_orders,
    c.accept_delivery_orders,
    c.accept_table_orders,
    
    -- Enabled flags
    c.delivery_enabled,
    c.dine_in_enabled,
    c.takeaway_enabled,
    
    -- Timing windows
    c.delivery_start_time,
    c.delivery_end_time,
    c.delivery_crosses_midnight,
    c.dine_in_start_time,
    c.dine_in_end_time,
    c.takeaway_start_time,
    c.takeaway_end_time,
    
    -- Current IST time
    NOW() AT TIME ZONE 'Asia/Kolkata' as current_ist_time,
    EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
    EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) as current_minutes,
    
    -- Check if in delivery window
    CASE 
        WHEN c.delivery_start_time = '00:00:00'::time AND 
             (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time)) >= 1439 
        THEN '24/7 - Always Open'
        WHEN c.delivery_crosses_midnight = true THEN
            CASE 
                WHEN (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) >= 
                     (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
                     OR
                     (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) <= 
                     (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
                THEN 'In Window'
                ELSE 'Outside Window'
            END
        ELSE
            CASE 
                WHEN (EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata')) * 60 + 
                      EXTRACT(MINUTE FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))) BETWEEN 
                     (EXTRACT(HOUR FROM c.delivery_start_time) * 60 + EXTRACT(MINUTE FROM c.delivery_start_time))
                     AND
                     (EXTRACT(HOUR FROM c.delivery_end_time) * 60 + EXTRACT(MINUTE FROM c.delivery_end_time))
                THEN 'In Window'
                ELSE 'Outside Window'
            END
    END as delivery_time_check,
    
    -- Status summary
    CASE 
        WHEN c.accepting_orders = false THEN '❌ Overall Closed'
        WHEN c.accept_delivery_orders = false THEN '❌ Delivery Turned Off'
        WHEN c.delivery_enabled = false THEN '❌ Delivery Disabled'
        WHEN c.accept_table_orders = false THEN '❌ Table Orders Turned Off'
        WHEN c.dine_in_enabled = false THEN '❌ Dine-In Disabled'
        ELSE '✅ Should be available'
    END as status_summary
    
FROM cafes c
WHERE LOWER(c.name) LIKE '%banna%chowki%' 
   OR c.slug = 'bannas-chowki'
   OR c.name ILIKE '%banna%';











