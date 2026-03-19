-- =====================================================
-- POINTS SYSTEM STATUS - ALL IN ONE VIEW
-- =====================================================
-- This shows ALL checks and stats in a single result set
-- =====================================================

SELECT 
    'SYSTEM STATUS' as report_type,
    jsonb_build_object(
        -- Structure Checks
        'tables_exist', (
            SELECT COUNT(*) = 5
            FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name IN ('cafe_loyalty_points', 'cafe_loyalty_transactions', 'orders', 'profiles', 'cafes')
        ),
        'functions_exist', (
            SELECT COUNT(*) >= 4
            FROM pg_proc
            WHERE proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion')
        ),
        'trigger_enabled', (
            SELECT COUNT(*) > 0 AND bool_and(tgenabled = 'O')
            FROM pg_trigger t
            WHERE tgrelid = 'public.orders'::regclass
            AND (tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%')
        ),
        'expiry_column_exists', (
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public'
                AND table_name = 'cafe_loyalty_transactions'
                AND column_name = 'expiry_date'
            )
        ),
        
        -- Data Quality Checks
        'orders_missing_points_7d', (
            SELECT COUNT(*)
            FROM public.orders o
            WHERE o.status = 'completed'
            AND o.user_id IS NOT NULL
            AND o.created_at >= NOW() - INTERVAL '7 days'
            AND NOT EXISTS (
                SELECT 1 FROM public.cafe_loyalty_transactions clt
                WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
            )
        ),
        'negative_balances', (
            SELECT COUNT(*)
            FROM public.cafe_loyalty_points
            WHERE points < 0
        ),
        'duplicate_transactions', (
            SELECT COUNT(*)
            FROM (
                SELECT order_id
                FROM public.cafe_loyalty_transactions
                WHERE order_id IS NOT NULL AND transaction_type = 'earned'
                GROUP BY order_id
                HAVING COUNT(*) > 1
            ) duplicates
        ),
        'missing_expiry_dates_30d', (
            SELECT COUNT(*)
            FROM public.cafe_loyalty_transactions
            WHERE transaction_type = 'earned'
            AND expiry_date IS NULL
            AND created_at >= NOW() - INTERVAL '30 days'
        ),
        
        -- Activity Stats
        'users_with_points', (
            SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points > 0
        ),
        'total_points', (
            SELECT COALESCE(SUM(points), 0) FROM public.cafe_loyalty_points
        ),
        'points_earned_7d', (
            SELECT COUNT(*) FROM public.cafe_loyalty_transactions 
            WHERE transaction_type = 'earned' AND created_at >= NOW() - INTERVAL '7 days'
        ),
        'points_redeemed_7d', (
            SELECT COUNT(*) FROM public.cafe_loyalty_transactions 
            WHERE transaction_type = 'redeemed' AND created_at >= NOW() - INTERVAL '7 days'
        ),
        'completed_orders_7d', (
            SELECT COUNT(*) FROM public.orders 
            WHERE status = 'completed' AND user_id IS NOT NULL 
            AND created_at >= NOW() - INTERVAL '7 days'
        ),
        
        -- Health Score
        'health_score', (
            SELECT 
                CASE 
                    WHEN (
                        SELECT COUNT(*) FROM public.orders o
                        WHERE o.status = 'completed' AND o.user_id IS NOT NULL
                        AND o.created_at >= NOW() - INTERVAL '7 days'
                        AND NOT EXISTS (
                            SELECT 1 FROM public.cafe_loyalty_transactions clt
                            WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
                        )
                    ) = 0 
                    AND (
                        SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points < 0
                    ) = 0
                    AND (
                        SELECT COUNT(*) >= 4 FROM pg_proc
                        WHERE proname IN ('award_points', 'calculate_points_earned', 'get_available_points', 'handle_cafe_loyalty_order_completion')
                    )
                    THEN 'EXCELLENT'
                    WHEN (
                        SELECT COUNT(*) FROM public.orders o
                        WHERE o.status = 'completed' AND o.user_id IS NOT NULL
                        AND o.created_at >= NOW() - INTERVAL '7 days'
                        AND NOT EXISTS (
                            SELECT 1 FROM public.cafe_loyalty_transactions clt
                            WHERE clt.order_id = o.id AND clt.transaction_type = 'earned'
                        )
                    ) <= 5
                    THEN 'GOOD'
                    ELSE 'NEEDS ATTENTION'
                END
        )
    ) as status_data;

