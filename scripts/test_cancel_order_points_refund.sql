-- =====================================================
-- TEST & VERIFY: Cancel Order with Points Refund
-- =====================================================
-- Use this to verify the functions are working correctly
-- =====================================================

-- 1. Verify functions exist
SELECT 
    'Function Check' as test_type,
    proname as function_name,
    pg_get_function_arguments(oid) as arguments
FROM pg_proc
WHERE proname IN ('cancel_order_with_reason', 'refund_redeemed_points', 'reverse_earned_points')
ORDER BY proname;

-- 2. Check recent cancelled orders and their points handling
SELECT 
    'Recent Cancelled Orders' as test_type,
    o.order_number,
    o.status,
    o.points_redeemed,
    o.points_earned,
    o.cancelled_at,
    o.cancellation_reason,
    -- Check for refund transactions
    (
        SELECT COUNT(*) 
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id 
        AND clt.transaction_type = 'refund'
        AND clt.points_change > 0
    ) as points_refunded_count,
    (
        SELECT COUNT(*) 
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id 
        AND clt.transaction_type = 'refund'
        AND clt.points_change < 0
    ) as points_reversed_count,
    -- Sum of refunded points
    (
        SELECT COALESCE(SUM(clt.points_change), 0)
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id 
        AND clt.transaction_type = 'refund'
        AND clt.points_change > 0
    ) as total_points_refunded,
    -- Sum of reversed points (absolute value)
    (
        SELECT ABS(COALESCE(SUM(clt.points_change), 0))
        FROM public.cafe_loyalty_transactions clt 
        WHERE clt.order_id = o.id 
        AND clt.transaction_type = 'refund'
        AND clt.points_change < 0
    ) as total_points_reversed
FROM public.orders o
WHERE o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.cancelled_at >= NOW() - INTERVAL '7 days'  -- Last 7 days
ORDER BY o.cancelled_at DESC
LIMIT 20;

-- 3. Check if points balances are correct after cancellations
SELECT 
    'Points Balance Verification' as test_type,
    u.full_name,
    u.email,
    c.name as cafe_name,
    clp.points as current_balance,
    -- Calculate expected balance from transactions
    (
        SELECT COALESCE(SUM(clt.points_change), 0)
        FROM public.cafe_loyalty_transactions clt
        WHERE clt.user_id = u.id
        AND clt.cafe_id = c.id
    ) as calculated_balance_from_transactions,
    -- Check for discrepancies
    CASE 
        WHEN clp.points != (
            SELECT COALESCE(SUM(clt.points_change), 0)
            FROM public.cafe_loyalty_transactions clt
            WHERE clt.user_id = u.id
            AND clt.cafe_id = c.id
        ) THEN '⚠️ MISMATCH'
        ELSE '✅ OK'
    END as balance_status
FROM public.cafe_loyalty_points clp
INNER JOIN public.profiles u ON clp.user_id = u.id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
WHERE clp.points > 0
    AND EXISTS (
        SELECT 1 
        FROM public.orders o
        WHERE o.user_id = u.id
        AND o.cafe_id = c.id
        AND o.status = 'cancelled'
        AND (o.points_redeemed > 0 OR o.points_earned > 0)
        AND o.cancelled_at >= NOW() - INTERVAL '7 days'
    )
LIMIT 10;

-- 4. Summary of points handling for cancelled orders
SELECT 
    'Summary' as test_type,
    COUNT(*) as total_cancelled_orders_with_points,
    SUM(o.points_redeemed) as total_points_redeemed,
    SUM(o.points_earned) as total_points_earned,
    -- Count refund transactions
    (
        SELECT COUNT(*)
        FROM public.cafe_loyalty_transactions clt
        INNER JOIN public.orders o2 ON clt.order_id = o2.id
        WHERE o2.status = 'cancelled'
        AND clt.transaction_type = 'refund'
        AND clt.points_change > 0
        AND o2.cancelled_at >= NOW() - INTERVAL '7 days'
    ) as refund_transactions_count,
    -- Total refunded
    (
        SELECT COALESCE(SUM(clt.points_change), 0)
        FROM public.cafe_loyalty_transactions clt
        INNER JOIN public.orders o2 ON clt.order_id = o2.id
        WHERE o2.status = 'cancelled'
        AND clt.transaction_type = 'refund'
        AND clt.points_change > 0
        AND o2.cancelled_at >= NOW() - INTERVAL '7 days'
    ) as total_points_refunded,
    -- Count reversal transactions
    (
        SELECT COUNT(*)
        FROM public.cafe_loyalty_transactions clt
        INNER JOIN public.orders o2 ON clt.order_id = o2.id
        WHERE o2.status = 'cancelled'
        AND clt.transaction_type = 'refund'
        AND clt.points_change < 0
        AND o2.cancelled_at >= NOW() - INTERVAL '7 days'
    ) as reversal_transactions_count,
    -- Total reversed (absolute)
    (
        SELECT ABS(COALESCE(SUM(clt.points_change), 0))
        FROM public.cafe_loyalty_transactions clt
        INNER JOIN public.orders o2 ON clt.order_id = o2.id
        WHERE o2.status = 'cancelled'
        AND clt.transaction_type = 'refund'
        AND clt.points_change < 0
        AND o2.cancelled_at >= NOW() - INTERVAL '7 days'
    ) as total_points_reversed
FROM public.orders o
WHERE o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.cancelled_at >= NOW() - INTERVAL '7 days';

