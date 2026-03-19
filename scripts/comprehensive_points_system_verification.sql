-- =====================================================
-- COMPREHENSIVE POINTS SYSTEM VERIFICATION
-- =====================================================
-- This script verifies that the points system is working correctly
-- Run this to check all aspects of the loyalty points system
-- =====================================================

-- =====================================================
-- SECTION 1: DATABASE STRUCTURE VERIFICATION
-- =====================================================

-- 1.1: Check if required tables exist
SELECT 
    '=== TABLE STRUCTURE CHECK ===' as section,
    table_name,
    CASE 
        WHEN table_name IN ('cafe_loyalty_points', 'cafe_loyalty_transactions', 'orders', 'profiles', 'cafes')
        THEN '✅ Exists'
        ELSE '❌ Missing'
    END as status
FROM information_schema.tables
WHERE table_schema = 'public'
    AND table_name IN ('cafe_loyalty_points', 'cafe_loyalty_transactions', 'orders', 'profiles', 'cafes')
ORDER BY table_name;

-- 1.2: Check if required columns exist in cafe_loyalty_points
SELECT 
    '=== CAFE_LOYALTY_POINTS COLUMNS ===' as section,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'cafe_loyalty_points'
ORDER BY ordinal_position;

-- 1.3: Check if required columns exist in cafe_loyalty_transactions
SELECT 
    '=== CAFE_LOYALTY_TRANSACTIONS COLUMNS ===' as section,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
    AND table_name = 'cafe_loyalty_transactions'
ORDER BY ordinal_position;

-- 1.4: Check if expiry_date column exists
SELECT 
    '=== EXPIRY_DATE COLUMN CHECK ===' as section,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'cafe_loyalty_transactions'
            AND column_name = 'expiry_date'
        ) THEN '✅ expiry_date column exists'
        ELSE '❌ expiry_date column MISSING'
    END as status;

-- =====================================================
-- SECTION 2: FUNCTION VERIFICATION
-- =====================================================

-- 2.1: Check if required functions exist
SELECT 
    '=== REQUIRED FUNCTIONS CHECK ===' as section,
    proname as function_name,
    CASE 
        WHEN proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion', 'redeem_points')
        THEN '✅ Exists'
        ELSE '⚠️ Check manually'
    END as status
FROM pg_proc
WHERE proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion', 'redeem_points')
ORDER BY proname;

-- 2.2: Test points calculation function
SELECT 
    '=== POINTS CALCULATION TEST ===' as section,
    calculate_points_earned(100.00) as test_100_rupees,
    calculate_points_earned(200.00) as test_200_rupees,
    calculate_points_earned(475.00) as test_475_rupees,
    calculate_points_earned(850.00) as test_850_rupees,
    'Expected: 5, 10, 23, 42' as expected_values;

-- 2.3: Test points calculation with order type
SELECT 
    '=== POINTS CALCULATION BY ORDER TYPE ===' as section,
    calculate_points_earned(200.00, 'delivery') as delivery_200,
    calculate_points_earned(200.00, 'dine_in') as dine_in_200,
    calculate_points_earned(200.00, 'takeaway') as takeaway_200,
    'Expected: 10, 5, 10' as expected_values;

-- =====================================================
-- SECTION 3: TRIGGER VERIFICATION
-- =====================================================

-- 3.1: Check if order completion trigger exists and is enabled
SELECT 
    '=== ORDER COMPLETION TRIGGER ===' as section,
    tgname as trigger_name,
    CASE 
        WHEN tgenabled = 'O' THEN '✅ Enabled'
        WHEN tgenabled = 'D' THEN '❌ Disabled'
        ELSE '⚠️ Unknown'
    END as status,
    tgrelid::regclass as table_name,
    proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgrelid = 'public.orders'::regclass
    AND (tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%')
ORDER BY tgname;

-- =====================================================
-- SECTION 4: DATA CONSISTENCY CHECKS
-- =====================================================

-- 4.1: Check if points balance matches transactions
SELECT 
    '=== POINTS BALANCE VS TRANSACTIONS ===' as section,
    clp.user_id,
    c.name as cafe_name,
    clp.points as balance_points,
    COALESCE(SUM(clt.points_change), 0) as calculated_from_transactions,
    (clp.points - COALESCE(SUM(clt.points_change), 0)) as difference,
    CASE 
        WHEN ABS(clp.points - COALESCE(SUM(clt.points_change), 0)) <= 1 THEN '✅ Match'
        ELSE '❌ Mismatch'
    END as status
FROM public.cafe_loyalty_points clp
INNER JOIN public.cafes c ON clp.cafe_id = c.id
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
WHERE clp.points > 0
GROUP BY clp.user_id, clp.cafe_id, c.name, clp.points
HAVING ABS(clp.points - COALESCE(SUM(clt.points_change), 0)) > 1
ORDER BY ABS(clp.points - COALESCE(SUM(clt.points_change), 0)) DESC
LIMIT 20;

-- 4.2: Check for completed orders without points transactions
SELECT 
    '=== COMPLETED ORDERS WITHOUT POINTS ===' as section,
    COUNT(*) as orders_without_points,
    COUNT(DISTINCT o.user_id) as affected_users,
    COUNT(DISTINCT o.cafe_id) as affected_cafes
FROM public.orders o
WHERE o.status = 'completed'
    AND o.user_id IS NOT NULL
    AND o.created_at >= NOW() - INTERVAL '7 days'
    AND NOT EXISTS (
        SELECT 1 FROM public.cafe_loyalty_transactions clt
        WHERE clt.order_id = o.id
        AND clt.transaction_type = 'earned'
    );

-- 4.3: Show sample completed orders without points
SELECT 
    '=== SAMPLE ORDERS WITHOUT POINTS (LAST 10) ===' as section,
    o.id,
    o.order_number,
    o.user_id,
    c.name as cafe_name,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.order_type,
    o.points_earned,
    o.created_at
FROM public.orders o
LEFT JOIN public.cafes c ON c.id = o.cafe_id
WHERE o.status = 'completed'
    AND o.user_id IS NOT NULL
    AND o.created_at >= NOW() - INTERVAL '7 days'
    AND NOT EXISTS (
        SELECT 1 FROM public.cafe_loyalty_transactions clt
        WHERE clt.order_id = o.id
        AND clt.transaction_type = 'earned'
    )
ORDER BY o.created_at DESC
LIMIT 10;

-- =====================================================
-- SECTION 5: POINTS EARNING VERIFICATION
-- =====================================================

-- 5.1: Recent completed orders and points earned
SELECT 
    '=== RECENT COMPLETED ORDERS (LAST 20) ===' as section,
    o.id,
    o.order_number,
    o.created_at,
    c.name as cafe_name,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.order_type,
    o.points_earned as order_points_earned,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.cafe_loyalty_transactions clt 
            WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
        ) THEN '✅ Has transaction'
        ELSE '❌ No transaction'
    END as has_transaction,
    (
        SELECT clt.points_change 
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
        LIMIT 1
    ) as transaction_points
FROM public.orders o
LEFT JOIN public.cafes c ON c.id = o.cafe_id
WHERE o.status = 'completed'
    AND o.user_id IS NOT NULL
    AND o.created_at >= NOW() - INTERVAL '7 days'
ORDER BY o.created_at DESC
LIMIT 20;

-- 5.2: Points earning summary (last 7 days)
SELECT 
    '=== POINTS EARNING SUMMARY (LAST 7 DAYS) ===' as section,
    COUNT(DISTINCT o.id) as completed_orders,
    COUNT(DISTINCT o.user_id) as users_with_orders,
    SUM(o.points_earned) as total_points_earned_in_orders,
    COUNT(DISTINCT clt.id) FILTER (WHERE clt.transaction_type = 'earned') as earned_transactions,
    SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned') as total_points_in_transactions,
    AVG(o.points_earned) as avg_points_per_order
FROM public.orders o
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.order_id = o.id AND clt.transaction_type = 'earned'
WHERE o.status = 'completed'
    AND o.user_id IS NOT NULL
    AND o.created_at >= NOW() - INTERVAL '7 days';

-- =====================================================
-- SECTION 6: POINTS REDEMPTION VERIFICATION
-- =====================================================

-- 6.1: Recent orders with points redeemed
SELECT 
    '=== RECENT ORDERS WITH POINTS REDEEMED (LAST 20) ===' as section,
    o.id,
    o.order_number,
    o.created_at,
    c.name as cafe_name,
    o.points_redeemed,
    o.total_amount,
    o.payment_method,
    o.payment_status,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM public.cafe_loyalty_transactions clt 
            WHERE clt.order_id = o.id AND clt.transaction_type = 'redeemed'
        ) THEN '✅ Has redemption transaction'
        ELSE '❌ No redemption transaction'
    END as has_redemption_transaction,
    (
        SELECT ABS(clt.points_change)
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id AND clt.transaction_type = 'redeemed'
        LIMIT 1
    ) as transaction_points_redeemed
FROM public.orders o
LEFT JOIN public.cafes c ON c.id = o.cafe_id
WHERE o.points_redeemed > 0
    AND o.created_at >= NOW() - INTERVAL '7 days'
ORDER BY o.created_at DESC
LIMIT 20;

-- 6.2: Points redemption summary
SELECT 
    '=== POINTS REDEMPTION SUMMARY (LAST 7 DAYS) ===' as section,
    COUNT(*) as orders_with_redemption,
    SUM(o.points_redeemed) as total_points_redeemed_in_orders,
    SUM(o.points_redeemed * 1.0) as total_rupees_value,
    COUNT(DISTINCT clt.id) FILTER (WHERE clt.transaction_type = 'redeemed') as redemption_transactions,
    SUM(ABS(clt.points_change)) FILTER (WHERE clt.transaction_type = 'redeemed') as total_points_in_transactions
FROM public.orders o
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.order_id = o.id AND clt.transaction_type = 'redeemed'
WHERE o.points_redeemed > 0
    AND o.created_at >= NOW() - INTERVAL '7 days';

-- =====================================================
-- SECTION 7: POINTS EXPIRY VERIFICATION
-- =====================================================

-- 7.1: Check expiry dates on earned transactions
SELECT 
    '=== EXPIRY DATE CHECK ===' as section,
    COUNT(*) FILTER (WHERE expiry_date IS NOT NULL) as transactions_with_expiry,
    COUNT(*) FILTER (WHERE expiry_date IS NULL) as transactions_without_expiry,
    COUNT(*) FILTER (WHERE expiry_date > NOW()) as active_points,
    COUNT(*) FILTER (WHERE expiry_date <= NOW()) as expired_points,
    COUNT(*) FILTER (WHERE expiry_date > NOW() AND expiry_date <= NOW() + INTERVAL '3 days') as expiring_soon
FROM public.cafe_loyalty_transactions
WHERE transaction_type = 'earned';

-- 7.2: Points expiring in next 7 days
SELECT 
    '=== POINTS EXPIRING IN NEXT 7 DAYS ===' as section,
    u.full_name,
    u.email,
    c.name as cafe_name,
    SUM(clt.points_change) FILTER (WHERE clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') as points_expiring,
    MIN(clt.expiry_date) FILTER (WHERE clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') as earliest_expiry,
    ROUND(EXTRACT(EPOCH FROM (MIN(clt.expiry_date) FILTER (WHERE clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') - NOW())) / 86400, 1) as days_until_expiry
FROM public.cafe_loyalty_transactions clt
INNER JOIN public.profiles u ON clt.user_id = u.id
INNER JOIN public.cafes c ON clt.cafe_id = c.id
WHERE clt.transaction_type = 'earned'
    AND clt.expiry_date > NOW()
    AND clt.expiry_date <= NOW() + INTERVAL '7 days'
GROUP BY u.id, u.full_name, u.email, c.name
HAVING SUM(clt.points_change) FILTER (WHERE clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') > 0
ORDER BY earliest_expiry ASC
LIMIT 20;

-- =====================================================
-- SECTION 8: SYSTEM HEALTH SUMMARY
-- =====================================================

-- 8.1: Overall system health
SELECT 
    '=== SYSTEM HEALTH SUMMARY ===' as section,
    (SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points > 0) as users_with_points,
    (SELECT SUM(points) FROM public.cafe_loyalty_points) as total_points_in_system,
    (SELECT COUNT(*) FROM public.cafe_loyalty_transactions WHERE transaction_type = 'earned' AND created_at >= NOW() - INTERVAL '7 days') as earned_transactions_7d,
    (SELECT COUNT(*) FROM public.cafe_loyalty_transactions WHERE transaction_type = 'redeemed' AND created_at >= NOW() - INTERVAL '7 days') as redeemed_transactions_7d,
    (SELECT COUNT(*) FROM public.orders WHERE status = 'completed' AND user_id IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days') as completed_orders_7d,
    (SELECT COUNT(*) FROM public.orders WHERE status = 'completed' AND user_id IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days' AND NOT EXISTS (
        SELECT 1 FROM public.cafe_loyalty_transactions clt WHERE clt.order_id = orders.id AND clt.transaction_type = 'earned'
    )) as orders_missing_points_7d;

-- 8.2: Points activity by cafe (last 7 days)
SELECT 
    '=== POINTS ACTIVITY BY CAFE (LAST 7 DAYS) ===' as section,
    c.name as cafe_name,
    COUNT(DISTINCT clt.user_id) FILTER (WHERE clt.transaction_type = 'earned') as users_earned_points,
    SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned') as total_points_earned,
    COUNT(DISTINCT clt.user_id) FILTER (WHERE clt.transaction_type = 'redeemed') as users_redeemed_points,
    SUM(ABS(clt.points_change)) FILTER (WHERE clt.transaction_type = 'redeemed') as total_points_redeemed,
    COUNT(DISTINCT clp.user_id) FILTER (WHERE clp.points > 0) as current_users_with_points
FROM public.cafes c
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.cafe_id = c.id AND clt.created_at >= NOW() - INTERVAL '7 days'
LEFT JOIN public.cafe_loyalty_points clp ON clp.cafe_id = c.id
WHERE c.is_active = true
GROUP BY c.id, c.name
HAVING SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned') > 0
    OR SUM(ABS(clt.points_change)) FILTER (WHERE clt.transaction_type = 'redeemed') > 0
ORDER BY total_points_earned DESC;

-- =====================================================
-- SECTION 9: COMMON ISSUES CHECK
-- =====================================================

-- 9.1: Check for negative points balances
SELECT 
    '=== NEGATIVE POINTS BALANCES ===' as section,
    u.full_name,
    u.email,
    c.name as cafe_name,
    clp.points as balance,
    '❌ Negative balance detected' as issue
FROM public.cafe_loyalty_points clp
INNER JOIN public.profiles u ON clp.user_id = u.id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
WHERE clp.points < 0;

-- 9.2: Check for transactions without expiry dates (earned)
SELECT 
    '=== EARNED TRANSACTIONS WITHOUT EXPIRY (LAST 30 DAYS) ===' as section,
    COUNT(*) as transactions_without_expiry,
    COUNT(DISTINCT user_id) as affected_users
FROM public.cafe_loyalty_transactions
WHERE transaction_type = 'earned'
    AND expiry_date IS NULL
    AND created_at >= NOW() - INTERVAL '30 days';

-- 9.3: Check for duplicate transactions for same order
SELECT 
    '=== DUPLICATE TRANSACTIONS CHECK ===' as section,
    order_id,
    COUNT(*) as transaction_count,
    '⚠️ Duplicate found' as issue
FROM public.cafe_loyalty_transactions
WHERE order_id IS NOT NULL
    AND transaction_type = 'earned'
GROUP BY order_id
HAVING COUNT(*) > 1
ORDER BY transaction_count DESC
LIMIT 20;

-- =====================================================
-- SECTION 10: RECOMMENDATIONS
-- =====================================================

SELECT 
    '=== VERIFICATION COMPLETE ===' as section,
    'Review all sections above for issues' as instruction,
    'Green checkmarks (✅) = OK' as status_ok,
    'Red X marks (❌) = Issue found' as status_issue,
    'Yellow warnings (⚠️) = Needs attention' as status_warning;

