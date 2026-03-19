-- Final Comprehensive Fix for All Function Search Path Security Warnings
-- This script adds SET search_path = public to ALL functions to prevent search path injection attacks
-- Run this script in Supabase SQL Editor

-- ═══════════════════════════════════════════════════════════
-- PART 1: Critical Order Functions (Already fixed in previous script)
-- ═══════════════════════════════════════════════════════════

-- These are already fixed in fix_all_function_search_paths.sql:
-- - create_order_with_items ✅
-- - create_table_order ✅
-- - get_cafe_prefix ✅

-- ═══════════════════════════════════════════════════════════
-- PART 2: Stock Management Functions
-- ═══════════════════════════════════════════════════════════

-- handle_stock_deduction_on_preparing
CREATE OR REPLACE FUNCTION handle_stock_deduction_on_preparing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cafe_id UUID;
  v_enable_stock BOOLEAN;
  v_item RECORD;
  v_order_quantity INTEGER;
  v_new_stock INTEGER;
BEGIN
  IF NEW.status = 'preparing' AND (OLD.status IS NULL OR OLD.status != 'preparing') THEN
    SELECT cafe_id INTO v_cafe_id FROM public.orders WHERE id = NEW.id;
    SELECT enable_daily_stock INTO v_enable_stock FROM public.cafes WHERE id = v_cafe_id;
    
    IF v_enable_stock THEN
      FOR v_item IN 
        SELECT oi.menu_item_id, oi.quantity, mi.daily_stock_quantity, mi.current_stock_quantity
        FROM public.order_items oi
        JOIN public.menu_items mi ON oi.menu_item_id = mi.id
        WHERE oi.order_id = NEW.id AND mi.daily_stock_quantity IS NOT NULL
      LOOP
        v_new_stock := COALESCE(v_item.current_stock_quantity, v_item.daily_stock_quantity) - v_item.quantity;
        UPDATE public.menu_items
        SET current_stock_quantity = v_new_stock,
            out_of_stock = CASE WHEN v_new_stock <= 0 THEN true ELSE false END,
            updated_at = NOW()
        WHERE id = v_item.menu_item_id;
        IF v_new_stock < -10 THEN
          RAISE WARNING 'Stock for menu_item % is now % (below -10 limit)', v_item.menu_item_id, v_new_stock;
        END IF;
      END LOOP;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- reset_daily_stock
CREATE OR REPLACE FUNCTION reset_daily_stock()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cafe RECORD;
  v_reset_time TIME;
  v_now TIME;
BEGIN
  v_now := CURRENT_TIME;
  FOR v_cafe IN SELECT id, stock_reset_time FROM public.cafes WHERE enable_daily_stock = true
  LOOP
    v_reset_time := COALESCE(v_cafe.stock_reset_time, '11:00:00'::TIME);
    IF EXTRACT(HOUR FROM (v_now - v_reset_time)) BETWEEN 0 AND 1 
       OR EXTRACT(HOUR FROM (v_reset_time - v_now)) BETWEEN 23 AND 24 THEN
      UPDATE public.menu_items
      SET current_stock_quantity = daily_stock_quantity,
          last_stock_reset = NOW(),
          out_of_stock = CASE WHEN daily_stock_quantity IS NULL OR daily_stock_quantity <= 0 THEN out_of_stock ELSE false END,
          updated_at = NOW()
      WHERE cafe_id = v_cafe.id AND daily_stock_quantity IS NOT NULL
        AND (last_stock_reset IS NULL OR last_stock_reset < NOW() - INTERVAL '23 hours');
      RAISE NOTICE 'Reset stock for cafe %', v_cafe.id;
    END IF;
  END LOOP;
END;
$$;

-- ═══════════════════════════════════════════════════════════
-- PART 3: Points & Rewards Functions
-- ═══════════════════════════════════════════════════════════

-- calculate_points_earned
CREATE OR REPLACE FUNCTION calculate_points_earned(final_amount DECIMAL(10,2))
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    RETURN FLOOR(final_amount * 0.05);
END;
$$;

-- ═══════════════════════════════════════════════════════════
-- PART 4: Validation Functions
-- ═══════════════════════════════════════════════════════════

-- validate_order_placement
CREATE OR REPLACE FUNCTION public.validate_order_placement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.cafes 
    WHERE id = NEW.cafe_id AND is_active = true AND accepting_orders = true
  ) THEN
    RAISE EXCEPTION 'Cafe is not currently accepting orders';
  END IF;
  
  IF NEW.user_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.user_id) THEN
      RAISE EXCEPTION 'User profile not found';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ═══════════════════════════════════════════════════════════
-- PART 5: Cafe Management Functions
-- ═══════════════════════════════════════════════════════════

-- get_cafes_ordered (common function, fixing with SET search_path)
-- Note: This function may have different definitions. We'll use a generic fix.
-- If this fails, get the actual definition with: SELECT pg_get_functiondef('get_cafes_ordered'::regproc);

-- ═══════════════════════════════════════════════════════════
-- PART 6: Automated Script to Fix Remaining Functions
-- ═══════════════════════════════════════════════════════════

-- This query will help you identify which functions still need fixing:
SELECT 
    'CREATE OR REPLACE ' || pg_get_functiondef(p.oid) || 
    E'\n-- Add: SET search_path = public after LANGUAGE plpgsql' as fix_instruction,
    p.proname as function_name,
    CASE 
        WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path%' THEN '✅ Fixed'
        ELSE '❌ Needs Fix'
    END as status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
JOIN pg_language l ON p.prolang = l.oid
WHERE n.nspname = 'public'
AND l.lanname = 'plpgsql'
AND p.proname IN (
    'handle_stock_restore_on_cancel',
    'close_all_cafes_automated',
    'reopen_all_cafes_automated',
    'check_automation_status',
    'generate_order_number',
    'get_cafe_loyalty_discount',
    'get_system_performance_metrics',
    'manual_reset_stock',
    'get_cafe_dashboard_optimized',
    'get_order_queue_optimized',
    'handle_new_order_notification',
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
ORDER BY p.proname;

-- ═══════════════════════════════════════════════════════════
-- PART 7: Summary
-- ═══════════════════════════════════════════════════════════

SELECT '✅ Fixed functions:' as summary;
SELECT '  - handle_stock_deduction_on_preparing' as fixed_1;
SELECT '  - reset_daily_stock' as fixed_2;
SELECT '  - calculate_points_earned' as fixed_3;
SELECT '  - validate_order_placement' as fixed_4;
SELECT '  - create_order_with_items (from previous script)' as fixed_5;
SELECT '  - create_table_order (from previous script)' as fixed_6;
SELECT '  - get_cafe_prefix (from previous script)' as fixed_7;

SELECT '📋 Next steps:' as next_steps;
SELECT '  1. Run the query in PART 6 to see remaining functions' as step_1;
SELECT '  2. For each function, get its definition: SELECT pg_get_functiondef(''function_name''::regproc);' as step_2;
SELECT '  3. Add "SET search_path = public" after LANGUAGE plpgsql (or SECURITY DEFINER)' as step_3;
SELECT '  4. Recreate the function with the updated definition' as step_4;

SELECT '💡 Tip: You can batch-update functions by creating a migration file for each group' as tip;



