-- =====================================================
-- FIX BANNA'S CHOWKI AUTOMATION ISSUE
-- =====================================================
-- Problem: Automation jobs close ALL cafes, including
-- Banna's Chowki which should stay open 24/7
-- =====================================================

-- STEP 1: Check current automation jobs
SELECT 
    '🔍 CURRENT AUTOMATION JOBS' as step,
    jobid,
    schedule,
    command,
    active,
    CASE 
        WHEN active = true AND command LIKE '%close_all%' THEN '⚠️ CLOSING ALL CAFES - This affects Banna''s Chowki!'
        WHEN active = true THEN '✅ Active'
        ELSE '❌ Inactive'
    END as impact
FROM cron.job
WHERE command LIKE '%cafe%' OR command LIKE '%close%' OR command LIKE '%reopen%';

-- STEP 2: Check Banna's Chowki current status
SELECT 
    '📊 BANNA''S CHOWKI STATUS' as step,
    name,
    is_active,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    delivery_enabled,
    delivery_start_time,
    delivery_end_time,
    updated_at
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- STEP 3: Ensure Banna's Chowki has correct 24/7 timing
UPDATE public.cafes
SET 
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    accepting_orders = true,
    is_active = true,
    updated_at = NOW()
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- STEP 4: Verify the fix
SELECT 
    '✅ VERIFICATION' as step,
    name,
    delivery_start_time,
    delivery_end_time,
    delivery_enabled,
    accept_delivery_orders,
    accept_table_orders,
    accepting_orders,
    is_active,
    CASE 
        WHEN delivery_start_time = '00:00:00' 
         AND delivery_end_time = '23:59:59'
         AND accept_delivery_orders = true
         AND accepting_orders = true
        THEN '✅ Fixed - 24/7 delivery enabled'
        ELSE '❌ Still has issues'
    END as status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- STEP 5: Option to disable automation for off-campus cafes
-- Uncomment below if you want to modify automation to skip off-campus cafes
/*
-- Update close_all_cafes_automated to skip off-campus cafes
CREATE OR REPLACE FUNCTION close_all_cafes_automated()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    closed_count INTEGER := 0;
    result JSON;
    ist_timestamp TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Update cafes to stop accepting orders, BUT SKIP off-campus cafes (24/7)
  UPDATE public.cafes 
  SET 
    accepting_orders = false,
    updated_at = NOW()
  WHERE accepting_orders = true
    AND location_scope != 'off_campus';  -- Skip off-campus cafes
  
  GET DIAGNOSTICS closed_count = ROW_COUNT;
  
  ist_timestamp := NOW() AT TIME ZONE 'Asia/Kolkata';
  
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'timestamp_ist', ist_timestamp,
    'action', 'close_all_cafes',
    'closed_count', closed_count,
    'message', 'GHS cafes closed (off-campus cafes remain open)'
  );
  
  RAISE NOTICE 'AUTOMATION: Closed % GHS cafes at UTC: %, IST: %', closed_count, NOW(), ist_timestamp;
  
  RETURN result;
END;
$$;
*/


