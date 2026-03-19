-- =====================================================
-- POINTS SYSTEM HEALTH CHECK
-- =====================================================
-- Single query that shows all health checks clearly
-- =====================================================

SELECT 
    '✅ Tables' as check_name,
    CASE 
        WHEN (SELECT COUNT(*) FROM information_schema.tables
              WHERE table_schema = 'public'
              AND table_name IN ('cafe_loyalty_points', 'cafe_loyalty_transactions', 'orders', 'profiles', 'cafes')) = 5
        THEN '✅ All 5 tables exist'
        ELSE '❌ Missing tables'
    END as status
UNION ALL
SELECT 
    '✅ Functions',
    CASE 
        WHEN (SELECT COUNT(*) FROM pg_proc
              WHERE proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion')) >= 4
        THEN '✅ All key functions exist'
        ELSE '❌ Missing functions'
    END
UNION ALL
SELECT 
    '✅ Trigger',
    CASE 
        WHEN (SELECT COUNT(*) > 0 AND bool_and(tgenabled = 'O')
              FROM pg_trigger t
              WHERE tgrelid = 'public.orders'::regclass
              AND (tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%'))
        THEN '✅ Trigger enabled'
        WHEN (SELECT COUNT(*) > 0 FROM pg_trigger t
              WHERE tgrelid = 'public.orders'::regclass
              AND (tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%'))
        THEN '⚠️ Trigger exists but disabled'
        ELSE '❌ Trigger missing'
    END
UNION ALL
SELECT 
    '✅ Expiry Column',
    CASE 
        WHEN (SELECT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public'
                AND table_name = 'cafe_loyalty_transactions'
                AND column_name = 'expiry_date'
            ))
        THEN '✅ expiry_date column exists'
        ELSE '❌ expiry_date column missing'
    END
UNION ALL
SELECT 
    '✅ Orders Missing Points',
    CASE 
        WHEN (SELECT COUNT(*) FROM public.orders o
              WHERE o.status = 'completed'
              AND o.user_id IS NOT NULL
              AND o.created_at >= NOW() - INTERVAL '7 days'
              AND NOT EXISTS (
                  SELECT 1 FROM public.cafe_loyalty_transactions clt
                  WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
              )) = 0
        THEN '✅ All orders have points (0 missing)'
        ELSE '❌ ' || (SELECT COUNT(*)::TEXT FROM public.orders o
              WHERE o.status = 'completed'
              AND o.user_id IS NOT NULL
              AND o.created_at >= NOW() - INTERVAL '7 days'
              AND NOT EXISTS (
                  SELECT 1 FROM public.cafe_loyalty_transactions clt
                  WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
              )) || ' orders missing points'
    END
UNION ALL
SELECT 
    '✅ Negative Balances',
    CASE 
        WHEN (SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points < 0) = 0
        THEN '✅ No negative balances'
        ELSE '❌ ' || (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_points WHERE points < 0) || ' negative balance(s)'
    END
UNION ALL
SELECT 
    '✅ Duplicate Transactions',
    CASE 
        WHEN (SELECT COUNT(*) FROM (
                SELECT order_id
                FROM public.cafe_loyalty_transactions
                WHERE order_id IS NOT NULL AND transaction_type = 'earned'
                GROUP BY order_id
                HAVING COUNT(*) > 1
            ) duplicates) = 0
        THEN '✅ No duplicates'
        ELSE '⚠️ ' || (SELECT COUNT(*)::TEXT FROM (
                SELECT order_id
                FROM public.cafe_loyalty_transactions
                WHERE order_id IS NOT NULL AND transaction_type = 'earned'
                GROUP BY order_id
                HAVING COUNT(*) > 1
            ) duplicates) || ' duplicate(s)'
    END
UNION ALL
SELECT 
    '✅ Missing Expiry Dates',
    CASE 
        WHEN (SELECT COUNT(*) FROM public.cafe_loyalty_transactions
              WHERE transaction_type = 'earned'
              AND expiry_date IS NULL
              AND created_at >= NOW() - INTERVAL '30 days') = 0
        THEN '✅ All have expiry dates'
        ELSE '⚠️ ' || (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_transactions
              WHERE transaction_type = 'earned'
              AND expiry_date IS NULL
              AND created_at >= NOW() - INTERVAL '30 days') || ' without expiry (30d)'
    END
UNION ALL
SELECT 
    '📊 System Activity',
    '✅ ' || (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_transactions 
              WHERE created_at >= NOW() - INTERVAL '7 days') || ' transactions (7 days)'
UNION ALL
SELECT 
    '📊 Users with Points',
    (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_points WHERE points > 0) || ' users'
UNION ALL
SELECT 
    '📊 Total Points',
    (SELECT COALESCE(SUM(points), 0)::TEXT FROM public.cafe_loyalty_points) || ' points'
UNION ALL
SELECT 
    '📊 Points Earned (7d)',
    (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_transactions 
     WHERE transaction_type = 'earned' AND created_at >= NOW() - INTERVAL '7 days') || ' transactions'
UNION ALL
SELECT 
    '📊 Points Redeemed (7d)',
    (SELECT COUNT(*)::TEXT FROM public.cafe_loyalty_transactions 
     WHERE transaction_type = 'redeemed' AND created_at >= NOW() - INTERVAL '7 days') || ' transactions'
UNION ALL
SELECT 
    '📊 Completed Orders (7d)',
    (SELECT COUNT(*)::TEXT FROM public.orders 
     WHERE status = 'completed' AND user_id IS NOT NULL 
     AND created_at >= NOW() - INTERVAL '7 days') || ' orders'
ORDER BY 
    CASE 
        WHEN check_name LIKE '✅%' THEN 1
        WHEN check_name LIKE '📊%' THEN 2
        ELSE 3
    END,
    check_name;

