-- Auto-Fix All Function Search Path Security Warnings
-- This script automatically generates fixed CREATE statements for all functions
-- that need SET search_path = public added

-- ═══════════════════════════════════════════════════════════
-- PART 1: Functions we can fix directly (known definitions)
-- ═══════════════════════════════════════════════════════════

-- These are already fixed in fix_all_functions_search_path_final.sql
-- Just ensuring they're included here for completeness

-- ═══════════════════════════════════════════════════════════
-- PART 2: Generate fixed CREATE statements for ALL remaining functions
-- ═══════════════════════════════════════════════════════════

-- This query generates CREATE OR REPLACE statements with SET search_path added
-- Copy the output and run it to fix all functions at once

SELECT 
    '-- Fixing function: ' || p.proname || E'\n' ||
    regexp_replace(
        pg_get_functiondef(p.oid),
        '(\s+(LANGUAGE\s+plpgsql|SECURITY\s+DEFINER))(\s+AS\s+\$\$)',
        E'\\1\nSET search_path = public\\3',
        'g'
    ) || E';\n' as fixed_function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
JOIN pg_language l ON p.prolang = l.oid
WHERE n.nspname = 'public'
AND l.lanname = 'plpgsql'
AND p.proname IN (
    'handle_stock_deduction_on_preparing',
    'calculate_points_earned',
    'close_all_cafes_automated',
    'reopen_all_cafes_automated',
    'check_automation_status',
    'generate_order_number',
    'get_cafe_loyalty_discount',
    'get_system_performance_metrics',
    'manual_reset_stock',
    'get_cafe_dashboard_optimized',
    'handle_stock_restore_on_cancel',
    'get_order_queue_optimized',
    'handle_new_order_notification',
    'reset_daily_stock',
    'validate_order_placement',
    'is_valid_daily_order_number',
    'prevent_auto_cancel_on_confirmation',
    'trigger_auto_cancellation',
    'update_promotional_banners_updated_at',
    'update_push_subscriptions_updated_at',
    'get_user_push_subscriptions',
    'get_cafe_staff_push_subscriptions',
    'reopen_regular_cafes_11am',
    'reopen_late_night_cafes_11pm',
    'calculate_cafe_loyalty_level',
    'handle_order_status_update',
    'auto_cancel_old_orders',
    'cancel_order_with_reason',
    'check_and_auto_cancel_orders',
    'cleanup_old_data',
    'get_tier_discount',
    'validate_referral_code',
    'check_user_referral_limit',
    'calculate_team_member_reward',
    'get_user_cafe_loyalty_summary',
    'log_security_event',
    'update_cafe_loyalty_points',
    'close_all_cafes',
    'reopen_all_cafes',
    'get_cafes_ordered',
    'update_saved_addresses_updated_at',
    'ensure_single_default_address',
    'create_order_with_items',
    'create_table_order',
    'get_cafe_prefix'
)
AND pg_get_functiondef(p.oid) NOT LIKE '%SET search_path%'
ORDER BY p.proname;

-- ═══════════════════════════════════════════════════════════
-- PART 3: Alternative - Use DO block to automatically fix functions
-- ═══════════════════════════════════════════════════════════

-- This approach uses dynamic SQL to fix functions automatically
-- WARNING: This is more complex and may need adjustments for each function signature

DO $$
DECLARE
    func_record RECORD;
    func_def TEXT;
    fixed_def TEXT;
    func_name TEXT;
BEGIN
    FOR func_record IN 
        SELECT 
            p.oid,
            p.proname as func_name,
            pg_get_functiondef(p.oid) as func_def
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        JOIN pg_language l ON p.prolang = l.oid
        WHERE n.nspname = 'public'
        AND l.lanname = 'plpgsql'
        AND p.proname IN (
            'handle_stock_deduction_on_preparing',
            'calculate_points_earned',
            'close_all_cafes_automated',
            'reopen_all_cafes_automated',
            'check_automation_status',
            'generate_order_number',
            'get_cafe_loyalty_discount',
            'get_system_performance_metrics',
            'manual_reset_stock',
            'get_cafe_dashboard_optimized',
            'handle_stock_restore_on_cancel',
            'get_order_queue_optimized',
            'handle_new_order_notification',
            'reset_daily_stock',
            'validate_order_placement',
            'is_valid_daily_order_number',
            'prevent_auto_cancel_on_confirmation',
            'trigger_auto_cancellation',
            'update_promotional_banners_updated_at',
            'update_push_subscriptions_updated_at',
            'get_user_push_subscriptions',
            'get_cafe_staff_push_subscriptions',
            'reopen_regular_cafes_11am',
            'reopen_late_night_cafes_11pm',
            'calculate_cafe_loyalty_level',
            'handle_order_status_update',
            'auto_cancel_old_orders',
            'cancel_order_with_reason',
            'check_and_auto_cancel_orders',
            'cleanup_old_data',
            'get_tier_discount',
            'validate_referral_code',
            'check_user_referral_limit',
            'calculate_team_member_reward',
            'get_user_cafe_loyalty_summary',
            'log_security_event',
            'update_cafe_loyalty_points',
            'close_all_cafes',
            'reopen_all_cafes',
            'get_cafes_ordered',
            'update_saved_addresses_updated_at',
            'ensure_single_default_address'
        )
        AND pg_get_functiondef(p.oid) NOT LIKE '%SET search_path%'
    LOOP
        func_def := func_record.func_def;
        func_name := func_record.func_name;
        
        -- Add SET search_path after LANGUAGE plpgsql or SECURITY DEFINER
        -- Check if it has SECURITY DEFINER
        IF func_def ~* 'SECURITY\s+DEFINER' THEN
            -- Add after SECURITY DEFINER
            fixed_def := regexp_replace(
                func_def,
                '(\s+SECURITY\s+DEFINER)(\s+AS\s+\$\$)',
                E'\\1\nSET search_path = public\\2',
                'g'
            );
        ELSIF func_def ~* 'LANGUAGE\s+plpgsql' THEN
            -- Add after LANGUAGE plpgsql
            fixed_def := regexp_replace(
                func_def,
                '(\s+LANGUAGE\s+plpgsql)(\s+AS\s+\$\$)',
                E'\\1\nSET search_path = public\\2',
                'g'
            );
        ELSE
            -- Fallback: try to add before AS $$
            fixed_def := regexp_replace(
                func_def,
                '(\s+AS\s+\$\$)',
                E'\nSET search_path = public\\1',
                'g'
            );
        END IF;
        
        -- Execute the fixed definition
        BEGIN
            EXECUTE fixed_def;
            RAISE NOTICE '✅ Fixed function: %', func_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING '❌ Failed to fix function %: %', func_name, SQLERRM;
            -- Log the function definition for manual fixing
            RAISE NOTICE 'Function definition for %:', func_name;
            RAISE NOTICE '%', func_def;
        END;
    END LOOP;
    
    RAISE NOTICE '✅ Finished processing all functions';
END $$;

-- ═══════════════════════════════════════════════════════════
-- PART 4: Verification Query
-- ═══════════════════════════════════════════════════════════

-- After running the fixes, verify which functions still need updating:
SELECT 
    p.proname as function_name,
    CASE 
        WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path%' THEN '✅ Fixed'
        ELSE '❌ Still needs fix'
    END as status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
JOIN pg_language l ON p.prolang = l.oid
WHERE n.nspname = 'public'
AND l.lanname = 'plpgsql'
AND p.proname IN (
    'handle_stock_deduction_on_preparing',
    'calculate_points_earned',
    'close_all_cafes_automated',
    'reopen_all_cafes_automated',
    'check_automation_status',
    'generate_order_number',
    'get_cafe_loyalty_discount',
    'get_system_performance_metrics',
    'manual_reset_stock',
    'get_cafe_dashboard_optimized',
    'handle_stock_restore_on_cancel',
    'get_order_queue_optimized',
    'handle_new_order_notification',
    'reset_daily_stock',
    'validate_order_placement',
    'is_valid_daily_order_number',
    'prevent_auto_cancel_on_confirmation',
    'trigger_auto_cancellation',
    'update_promotional_banners_updated_at',
    'update_push_subscriptions_updated_at',
    'get_user_push_subscriptions',
    'get_cafe_staff_push_subscriptions',
    'reopen_regular_cafes_11am',
    'reopen_late_night_cafes_11pm',
    'calculate_cafe_loyalty_level',
    'handle_order_status_update',
    'auto_cancel_old_orders',
    'cancel_order_with_reason',
    'check_and_auto_cancel_orders',
    'cleanup_old_data',
    'get_tier_discount',
    'validate_referral_code',
    'check_user_referral_limit',
    'calculate_team_member_reward',
    'get_user_cafe_loyalty_summary',
    'log_security_event',
    'update_cafe_loyalty_points',
    'close_all_cafes',
    'reopen_all_cafes',
    'get_cafes_ordered',
    'update_saved_addresses_updated_at',
    'ensure_single_default_address',
    'create_order_with_items',
    'create_table_order',
    'get_cafe_prefix'
)
ORDER BY 
    CASE WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path%' THEN 1 ELSE 0 END,
    p.proname;

-- ═══════════════════════════════════════════════════════════
-- USAGE INSTRUCTIONS
-- ═══════════════════════════════════════════════════════════

-- OPTION 1: Use PART 2 query to generate fixed CREATE statements
--   1. Run the SELECT query in PART 2
--   2. Copy all the output
--   3. Paste and execute in SQL editor
--   4. Run PART 4 to verify

-- OPTION 2: Use PART 3 DO block to auto-fix (recommended)
--   1. Run the DO block in PART 3
--   2. It will automatically fix all functions
--   3. Check the NOTICE messages for success/failure
--   4. Run PART 4 to verify

-- OPTION 3: Manual approach
--   1. Run PART 4 to see which functions need fixing
--   2. For each function, run: SELECT pg_get_functiondef('function_name'::regproc);
--   3. Manually add SET search_path = public
--   4. Recreate the function

SELECT '📋 Choose one of the options above to fix all functions' as instructions;

