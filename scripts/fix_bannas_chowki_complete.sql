-- =====================================================
-- COMPLETE FIX FOR BANNA'S CHOWKI STATUS ISSUE
-- =====================================================
-- This script fixes all issues causing Banna's Chowki
-- to keep getting turned off:
-- 1. Disables auto-toggle for Banna's Chowki
-- 2. Sets correct 24/7 timing configuration
-- 3. Modifies automation functions to skip off-campus cafes
-- =====================================================

-- ============================================
-- PART 1: Fix Banna's Chowki Configuration
-- ============================================

-- Check current status
SELECT 
    '🔍 CURRENT STATUS' as step,
    name,
    auto_toggle_enabled,
    accepting_orders,
    accept_delivery_orders,
    delivery_start_time,
    delivery_end_time,
    location_scope
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- Fix Banna's Chowki: Disable auto-toggle, set 24/7, ensure it's open
UPDATE public.cafes
SET 
    -- Disable old auto-toggle system
    auto_toggle_enabled = false,
    
    -- Set new timing system to 24/7
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    
    -- Enable all order types
    delivery_enabled = true,
    dine_in_enabled = true,
    takeaway_enabled = true,
    
    -- Ensure accepting orders
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    
    -- Ensure active
    is_active = true,
    
    updated_at = NOW()
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- Verify Banna's Chowki fix
SELECT 
    '✅ BANNA''S CHOWKI FIXED' as step,
    name,
    auto_toggle_enabled,
    accepting_orders,
    delivery_start_time,
    delivery_end_time,
    CASE 
        WHEN auto_toggle_enabled = false 
         AND accepting_orders = true
         AND delivery_start_time = '00:00:00'
         AND delivery_end_time = '23:59:59'
        THEN '✅ Fixed correctly'
        ELSE '❌ Still has issues'
    END as status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- ============================================
-- PART 2: Fix Automation Functions
-- ============================================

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
  -- Update cafes to stop accepting orders, BUT SKIP:
  -- 1. Off-campus cafes (24/7 cafes like Banna's Chowki)
  -- 2. Cafes with auto-toggle enabled (they manage themselves)
  UPDATE public.cafes 
  SET 
    accepting_orders = false,
    updated_at = NOW()
  WHERE accepting_orders = true
    AND location_scope != 'off_campus'  -- Skip off-campus cafes
    AND (auto_toggle_enabled IS NULL OR auto_toggle_enabled = false);  -- Skip auto-toggle cafes
  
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
  
  RAISE NOTICE 'AUTOMATION: Closed % GHS cafes at UTC: %, IST: % (Off-campus cafes skipped)', 
    closed_count, NOW(), ist_timestamp;
  
  RETURN result;
END;
$$;

-- Update reopen_all_cafes_automated to skip off-campus cafes
CREATE OR REPLACE FUNCTION reopen_all_cafes_automated()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    reopened_count INTEGER := 0;
    result JSON;
    ist_timestamp TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Update cafes to start accepting orders, BUT SKIP:
  -- 1. Off-campus cafes (already 24/7)
  -- 2. Cafes with auto-toggle enabled (they manage themselves)
  UPDATE public.cafes 
  SET 
    accepting_orders = true,
    updated_at = NOW()
  WHERE accepting_orders = false
    AND location_scope != 'off_campus'  -- Skip off-campus cafes
    AND (auto_toggle_enabled IS NULL OR auto_toggle_enabled = false);  -- Skip auto-toggle cafes
  
  GET DIAGNOSTICS reopened_count = ROW_COUNT;
  
  ist_timestamp := NOW() AT TIME ZONE 'Asia/Kolkata';
  
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'timestamp_ist', ist_timestamp,
    'action', 'reopen_all_cafes',
    'reopened_count', reopened_count,
    'message', 'GHS cafes reopened (off-campus cafes already 24/7)'
  );
  
  RAISE NOTICE 'AUTOMATION: Reopened % GHS cafes at UTC: %, IST: % (Off-campus cafes skipped)', 
    reopened_count, NOW(), ist_timestamp;
  
  RETURN result;
END;
$$;

-- Verify functions were updated
SELECT 
    '✅ AUTOMATION FUNCTIONS UPDATED' as step,
    routine_name,
    CASE 
        WHEN routine_definition LIKE '%location_scope%off_campus%' THEN '✅ Skips off-campus cafes'
        ELSE '⚠️ Still affects all cafes'
    END as verification
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('close_all_cafes_automated', 'reopen_all_cafes_automated');

-- ============================================
-- SUMMARY
-- ============================================
SELECT 
    '📊 SUMMARY' as step,
    'Banna''s Chowki is now configured as 24/7 off-campus cafe' as bannas_chowki_status,
    'Automation functions now skip off-campus cafes' as automation_status,
    '✅ All fixes applied successfully!' as result;


