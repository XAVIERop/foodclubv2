-- =====================================================
-- CHECK IF TIMING IS BLOCKING BANNA'S CHOWKI
-- =====================================================
-- Banna's Chowki is off-campus, so it should have:
-- delivery_start_time = '00:00:00' (all day)
-- delivery_end_time = '23:59:59' (all day)
-- =====================================================

-- Check Banna's Chowki timing configuration
SELECT 
    '⏰ TIMING CONFIGURATION' as check_type,
    name,
    location_scope,
    delivery_enabled,
    delivery_start_time,
    delivery_end_time,
    delivery_crosses_midnight,
    dine_in_enabled,
    dine_in_start_time,
    dine_in_end_time,
    takeaway_enabled,
    takeaway_start_time,
    takeaway_end_time,
    -- Current IST time
    (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME as current_ist_time,
    -- Check if delivery should be allowed (IST)
    CASE 
        WHEN delivery_enabled = false THEN '❌ Delivery disabled flag'
        WHEN delivery_start_time IS NULL OR delivery_end_time IS NULL THEN '⚠️ No timing configured'
        WHEN delivery_start_time = '00:00:00' AND delivery_end_time = '23:59:59' THEN '✅ 24/7 delivery (correct for off-campus)'
        WHEN delivery_crosses_midnight = true THEN
            CASE 
                WHEN (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME >= delivery_start_time 
                  OR (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME <= delivery_end_time
                THEN '✅ Within window'
                ELSE '❌ Outside window'
            END
        ELSE
            CASE 
                WHEN (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME >= delivery_start_time 
                  AND (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME <= delivery_end_time
                THEN '✅ Within window'
                ELSE '❌ Outside window'
            END
    END as delivery_status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- Check if automation jobs are running
SELECT 
    '🤖 AUTOMATION JOBS' as check_type,
    jobid,
    schedule,
    command,
    active,
    CASE 
        WHEN active = true THEN '⚠️ ACTIVE - This will affect cafes!'
        ELSE '✅ Inactive'
    END as status
FROM cron.job
WHERE command LIKE '%close_all_cafes%' 
   OR command LIKE '%reopen_all_cafes%'
   OR command LIKE '%cafe%';


