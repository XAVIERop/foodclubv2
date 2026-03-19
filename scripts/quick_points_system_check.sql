-- =====================================================
-- QUICK POINTS SYSTEM CHECK
-- =====================================================
-- This shows all key verification results in one view
-- Run this to quickly see if your points system is healthy
-- =====================================================

-- =====================================================
-- COMPREHENSIVE STATUS REPORT
-- =====================================================

WITH system_checks AS (
    -- Check 1: Tables exist
    SELECT 
        'Tables' as check_type,
        CASE 
            WHEN COUNT(*) = 5 THEN '✅ All tables exist'
            ELSE '❌ Missing tables'
        END as status,
        COUNT(*)::TEXT || '/5 tables' as details
    FROM information_schema.tables
    WHERE table_schema = 'public'
        AND table_name IN ('cafe_loyalty_points', 'cafe_loyalty_transactions', 'orders', 'profiles', 'cafes')
    
    UNION ALL
    
    -- Check 2: Functions exist
    SELECT 
        'Functions' as check_type,
        CASE 
            WHEN COUNT(*) >= 4 THEN '✅ Key functions exist'
            ELSE '❌ Missing functions'
        END as status,
        COUNT(*)::TEXT || ' functions found' as details
    FROM pg_proc
    WHERE proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion')
    
    UNION ALL
    
    -- Check 3: Trigger exists and enabled
    SELECT 
        'Trigger' as check_type,
        CASE 
            WHEN COUNT(*) > 0 AND bool_and(tgenabled = 'O') THEN '✅ Trigger enabled'
            WHEN COUNT(*) > 0 THEN '⚠️ Trigger disabled'
            ELSE '❌ Trigger missing'
        END as status,
        COUNT(*)::TEXT || ' trigger(s) found' as details
    FROM pg_trigger t
    WHERE tgrelid = 'public.orders'::regclass
        AND (tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%')
    
    UNION ALL
    
    -- Check 4: Expiry date column
    SELECT 
        'Expiry Column' as check_type,
        CASE 
            WHEN EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public'
                AND table_name = 'cafe_loyalty_transactions'
                AND column_name = 'expiry_date'
            ) THEN '✅ expiry_date exists'
            ELSE '❌ expiry_date missing'
        END as status,
        'Column check' as details
    
    UNION ALL
    
    -- Check 5: Completed orders without points (last 7 days)
    SELECT 
        'Missing Points' as check_type,
        CASE 
            WHEN COUNT(*) = 0 THEN '✅ All orders have points'
            WHEN COUNT(*) <= 5 THEN '⚠️ ' || COUNT(*)::TEXT || ' orders missing points'
            ELSE '❌ ' || COUNT(*)::TEXT || ' orders missing points'
        END as status,
        COUNT(*)::TEXT || ' orders without points (7 days)' as details
    FROM public.orders o
    WHERE o.status = 'completed'
        AND o.user_id IS NOT NULL
        AND o.created_at >= NOW() - INTERVAL '7 days'
        AND NOT EXISTS (
            SELECT 1 FROM public.cafe_loyalty_transactions clt
            WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
        )
    
    UNION ALL
    
    -- Check 6: Negative balances
    SELECT 
        'Negative Balances' as check_type,
        CASE 
            WHEN COUNT(*) = 0 THEN '✅ No negative balances'
            ELSE '❌ ' || COUNT(*)::TEXT || ' negative balance(s)'
        END as status,
        COUNT(*)::TEXT || ' user(s) with negative points' as details
    FROM public.cafe_loyalty_points
    WHERE points < 0
    
    UNION ALL
    
    -- Check 7: Duplicate transactions
    SELECT 
        'Duplicate Transactions' as check_type,
        CASE 
            WHEN COUNT(*) = 0 THEN '✅ No duplicates'
            ELSE '⚠️ ' || COUNT(*)::TEXT || ' duplicate(s) found'
        END as status,
        COUNT(*)::TEXT || ' order(s) with duplicate transactions' as details
    FROM (
        SELECT order_id
        FROM public.cafe_loyalty_transactions
        WHERE order_id IS NOT NULL AND transaction_type = 'earned'
        GROUP BY order_id
        HAVING COUNT(*) > 1
    ) duplicates
    
    UNION ALL
    
    -- Check 8: Transactions without expiry (last 30 days)
    SELECT 
        'Missing Expiry Dates' as check_type,
        CASE 
            WHEN COUNT(*) = 0 THEN '✅ All have expiry dates'
            WHEN COUNT(*) <= 10 THEN '⚠️ ' || COUNT(*)::TEXT || ' without expiry'
            ELSE '❌ ' || COUNT(*)::TEXT || ' without expiry'
        END as status,
        COUNT(*)::TEXT || ' earned transactions without expiry (30 days)' as details
    FROM public.cafe_loyalty_transactions
    WHERE transaction_type = 'earned'
        AND expiry_date IS NULL
        AND created_at >= NOW() - INTERVAL '30 days'
    
    UNION ALL
    
    -- Check 9: Points activity (last 7 days)
    SELECT 
        'Activity' as check_type,
        CASE 
            WHEN COUNT(*) > 0 THEN '✅ System active'
            ELSE '⚠️ No recent activity'
        END as status,
        COUNT(*)::TEXT || ' transactions (7 days)' as details
    FROM public.cafe_loyalty_transactions
    WHERE created_at >= NOW() - INTERVAL '7 days'
    
    UNION ALL
    
    -- Check 10: Points balance consistency
    SELECT 
        'Balance Consistency' as check_type,
        CASE 
            WHEN COUNT(*) = 0 THEN '✅ All balances match'
            WHEN COUNT(*) <= 5 THEN '⚠️ ' || COUNT(*)::TEXT || ' mismatch(es)'
            ELSE '❌ ' || COUNT(*)::TEXT || ' mismatch(es)'
        END as status,
        COUNT(*)::TEXT || ' balance mismatch(es)' as details
    FROM (
        SELECT clp.user_id, clp.cafe_id
        FROM public.cafe_loyalty_points clp
        LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
        WHERE clp.points > 0
        GROUP BY clp.user_id, clp.cafe_id, clp.points
        HAVING ABS(clp.points - COALESCE(SUM(clt.points_change), 0)) > 1
    ) mismatches
)

SELECT 
    check_type,
    status,
    details
FROM system_checks
ORDER BY 
    CASE 
        WHEN status LIKE '❌%' THEN 1
        WHEN status LIKE '⚠️%' THEN 2
        ELSE 3
    END,
    check_type;

-- =====================================================
-- QUICK STATS
-- =====================================================

SELECT 
    '=== QUICK STATS ===' as section,
    (SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points > 0) as users_with_points,
    (SELECT SUM(points) FROM public.cafe_loyalty_points) as total_points,
    (SELECT COUNT(*) FROM public.cafe_loyalty_transactions WHERE transaction_type = 'earned' AND created_at >= NOW() - INTERVAL '7 days') as points_earned_7d,
    (SELECT COUNT(*) FROM public.cafe_loyalty_transactions WHERE transaction_type = 'redeemed' AND created_at >= NOW() - INTERVAL '7 days') as points_redeemed_7d,
    (SELECT COUNT(*) FROM public.orders WHERE status = 'completed' AND user_id IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days') as completed_orders_7d,
    (SELECT COUNT(*) FROM public.orders WHERE status = 'completed' AND user_id IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days' 
        AND NOT EXISTS (SELECT 1 FROM public.cafe_loyalty_transactions clt WHERE clt.order_id = orders.id AND clt.transaction_type = 'earned')) as orders_missing_points_7d;

