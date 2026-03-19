-- =====================================================
-- DIAGNOSE LOYALTY POINTS ISSUE
-- =====================================================
-- This script checks:
-- 1. If trigger exists and is enabled
-- 2. If there are completed orders without points
-- 3. If cafe_loyalty_points has data
-- 4. If profiles.loyalty_points is synced
-- =====================================================

-- 1. Check if trigger exists and is enabled
SELECT 
    '=== TRIGGER STATUS ===' as section,
    tgname as trigger_name,
    tgenabled as is_enabled,
    CASE 
        WHEN tgenabled = 'O' THEN 'Enabled'
        WHEN tgenabled = 'D' THEN 'Disabled'
        ELSE 'Unknown'
    END as status,
    pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger
WHERE tgrelid = 'public.orders'::regclass
  AND tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%'
ORDER BY tgname;

-- 2. Check if award_points function exists
SELECT 
    '=== AWARD_POINTS FUNCTION ===' as section,
    proname as function_name,
    pg_get_functiondef(oid) as function_definition
FROM pg_proc
WHERE proname = 'award_points';

-- 3. Check if handle_cafe_loyalty_order_completion function exists
SELECT 
    '=== TRIGGER FUNCTION ===' as section,
    proname as function_name,
    pg_get_functiondef(oid) as function_definition
FROM pg_proc
WHERE proname = 'handle_cafe_loyalty_order_completion';

-- 4. Count completed orders with user_id (should have points)
SELECT 
    '=== COMPLETED ORDERS SUMMARY ===' as section,
    COUNT(*) as total_completed_orders,
    COUNT(DISTINCT user_id) as unique_users_with_orders,
    COUNT(CASE WHEN points_earned IS NULL OR points_earned = 0 THEN 1 END) as orders_without_points,
    COUNT(CASE WHEN points_earned > 0 THEN 1 END) as orders_with_points,
    SUM(COALESCE(points_earned, 0)) as total_points_earned,
    SUM(COALESCE(total_amount, 0)) as total_amount
FROM public.orders
WHERE status = 'completed'
  AND user_id IS NOT NULL;

-- 5. Check cafe_loyalty_points table
SELECT 
    '=== CAFE_LOYALTY_POINTS SUMMARY ===' as section,
    COUNT(*) as total_records,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT cafe_id) as unique_cafes,
    SUM(points) as total_points,
    SUM(total_spent) as total_spent
FROM public.cafe_loyalty_points;

-- 6. Check profiles.loyalty_points, total_orders, and total_spent
SELECT 
    '=== PROFILES SUMMARY ===' as section,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN loyalty_points > 0 THEN 1 END) as profiles_with_points,
    COUNT(CASE WHEN loyalty_points = 0 OR loyalty_points IS NULL THEN 1 END) as profiles_with_zero_points,
    SUM(COALESCE(loyalty_points, 0)) as total_points_in_profiles,
    COUNT(CASE WHEN total_orders > 0 THEN 1 END) as profiles_with_orders,
    COUNT(CASE WHEN total_orders = 0 OR total_orders IS NULL THEN 1 END) as profiles_with_zero_orders,
    SUM(COALESCE(total_orders, 0)) as total_orders_count,
    COUNT(CASE WHEN total_spent > 0 THEN 1 END) as profiles_with_spending,
    COUNT(CASE WHEN total_spent = 0 OR total_spent IS NULL THEN 1 END) as profiles_with_zero_spending,
    SUM(COALESCE(total_spent, 0)) as total_spent_amount
FROM public.profiles;

-- 7. Sample completed orders without points
SELECT 
    '=== SAMPLE ORDERS WITHOUT POINTS ===' as section,
    o.id,
    o.order_number,
    o.user_id,
    o.cafe_id,
    o.status,
    o.total_amount,
    o.order_type,
    o.points_earned,
    o.created_at,
    o.updated_at
FROM public.orders o
WHERE o.status = 'completed'
  AND o.user_id IS NOT NULL
  AND (o.points_earned IS NULL OR o.points_earned = 0)
ORDER BY o.created_at DESC
LIMIT 10;

-- 8. Check if there are any loyalty transactions
SELECT 
    '=== LOYALTY TRANSACTIONS SUMMARY ===' as section,
    COUNT(*) as total_transactions,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT cafe_id) as unique_cafes,
    SUM(CASE WHEN transaction_type = 'earned' THEN points_change ELSE 0 END) as total_earned,
    SUM(CASE WHEN transaction_type = 'redeemed' THEN ABS(points_change) ELSE 0 END) as total_redeemed
FROM public.cafe_loyalty_transactions;

-- 9. Check recent completed orders and their points status
SELECT 
    '=== RECENT COMPLETED ORDERS (LAST 20) ===' as section,
    o.id,
    o.order_number,
    o.user_id,
    c.name as cafe_name,
    o.status,
    o.total_amount,
    o.order_type,
    o.points_earned,
    o.created_at,
    o.updated_at,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.cafe_loyalty_transactions clt 
            WHERE clt.order_id = o.id
        ) THEN 'Has transaction'
        ELSE 'No transaction'
    END as has_transaction
FROM public.orders o
LEFT JOIN public.cafes c ON c.id = o.cafe_id
WHERE o.status = 'completed'
  AND o.user_id IS NOT NULL
ORDER BY o.created_at DESC
LIMIT 20;

