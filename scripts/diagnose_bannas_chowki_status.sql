-- =====================================================
-- DIAGNOSE BANNA'S CHOWKI STATUS ISSUE
-- =====================================================
-- This checks all possible reasons why Banna's Chowki
-- keeps getting turned off
-- =====================================================

-- 1. Check current status of Banna's Chowki
SELECT 
    '🔍 CURRENT STATUS' as check_type,
    id,
    name,
    slug,
    is_active,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    dine_in_enabled,
    takeaway_enabled,
    delivery_start_time,
    delivery_end_time,
    delivery_crosses_midnight,
    dine_in_start_time,
    dine_in_end_time,
    takeaway_start_time,
    takeaway_end_time,
    updated_at,
    created_at
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki'
   OR slug = 'bannaschowki';

-- 2. Check if there are any cron jobs affecting cafes
SELECT 
    '⏰ CRON JOBS' as check_type,
    jobid,
    schedule,
    command,
    nodename,
    nodeport,
    database,
    username,
    active
FROM cron.job
WHERE command LIKE '%cafe%' OR command LIKE '%close%' OR command LIKE '%reopen%';

-- 3. Check recent updates to Banna's Chowki
SELECT 
    '📝 RECENT UPDATES' as check_type,
    id,
    name,
    is_active,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    updated_at,
    EXTRACT(EPOCH FROM (NOW() - updated_at))/60 as minutes_ago
FROM public.cafes
WHERE (LOWER(name) LIKE '%banna%chowki%' OR slug = 'bannas-chowki')
  AND updated_at > NOW() - INTERVAL '24 hours'
ORDER BY updated_at DESC;

-- 4. Check if timing restrictions are blocking it (current IST time)
SELECT 
    '⏰ TIMING CHECK (IST)' as check_type,
    name,
    delivery_enabled,
    delivery_start_time,
    delivery_end_time,
    delivery_crosses_midnight,
    -- Current IST time
    (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME as current_ist_time,
    -- Check if delivery is within window
    CASE 
        WHEN delivery_enabled = false THEN '❌ Delivery disabled'
        WHEN delivery_start_time IS NULL OR delivery_end_time IS NULL THEN '⚠️ No timing set'
        WHEN delivery_crosses_midnight = true THEN
            CASE 
                WHEN (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME >= delivery_start_time 
                  OR (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME <= delivery_end_time
                THEN '✅ Within window (crosses midnight)'
                ELSE '❌ Outside window (crosses midnight)'
            END
        ELSE
            CASE 
                WHEN (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME >= delivery_start_time 
                  AND (NOW() AT TIME ZONE 'Asia/Kolkata')::TIME <= delivery_end_time
                THEN '✅ Within window'
                ELSE '❌ Outside window'
            END
    END as delivery_timing_status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- 5. Check for any triggers that might auto-update
SELECT 
    '🔧 TRIGGERS' as check_type,
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'cafes'
  AND trigger_name LIKE '%cafe%' OR trigger_name LIKE '%order%';

-- 6. Check if there are any functions that update cafes automatically
SELECT 
    '⚙️ FUNCTIONS' as check_type,
    routine_name,
    routine_type,
    routine_definition
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND (
    routine_definition LIKE '%accepting_orders%'
    OR routine_definition LIKE '%accept_delivery%'
    OR routine_definition LIKE '%accept_table%'
    OR routine_definition LIKE '%banna%'
  )
  AND routine_name NOT LIKE 'pg_%';


