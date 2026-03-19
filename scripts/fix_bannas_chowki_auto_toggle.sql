-- =====================================================
-- FIX BANNA'S CHOWKI AUTO-TOGGLE ISSUE
-- =====================================================
-- Problem: Multiple automation functions are affecting
-- Banna's Chowki:
-- 1. close_all_cafes_automated() - closes ALL cafes
-- 2. update_cafe_status_by_timings() - if auto_toggle_enabled = true
-- =====================================================

-- STEP 1: Check if Banna's Chowki has auto_toggle_enabled
SELECT 
    '🔍 CHECK AUTO-TOGGLE SETTING' as step,
    name,
    auto_toggle_enabled,
    opening_time,
    closing_time,
    timing_crosses_midnight,
    accepting_orders,
    CASE 
        WHEN auto_toggle_enabled = true THEN '⚠️ AUTO-TOGGLE ENABLED - This will keep changing status!'
        ELSE '✅ Auto-toggle disabled'
    END as status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- STEP 2: Disable auto-toggle for Banna's Chowki (should be 24/7)
UPDATE public.cafes
SET 
    auto_toggle_enabled = false,  -- Disable auto-toggle
    accepting_orders = true,       -- Ensure it's open
    accept_delivery_orders = true,
    accept_table_orders = true,
    delivery_enabled = true,
    delivery_start_time = '00:00:00',
    delivery_end_time = '23:59:59',
    delivery_crosses_midnight = false,
    updated_at = NOW()
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';

-- STEP 3: Verify the fix
SELECT 
    '✅ VERIFICATION' as step,
    name,
    auto_toggle_enabled,
    accepting_orders,
    accept_delivery_orders,
    delivery_start_time,
    delivery_end_time,
    CASE 
        WHEN auto_toggle_enabled = false 
         AND accepting_orders = true
         AND delivery_start_time = '00:00:00'
         AND delivery_end_time = '23:59:59'
        THEN '✅ Fixed - Auto-toggle disabled, 24/7 enabled'
        ELSE '❌ Still has issues'
    END as status
FROM public.cafes
WHERE LOWER(name) LIKE '%banna%chowki%' 
   OR slug = 'bannas-chowki';


