-- =====================================================
-- CHECK RECENT ORDERS WITH POINTS USAGE AND EARNINGS
-- =====================================================
-- This query shows recent orders where points were used
-- and how many points were earned for each order
-- =====================================================

-- Query 1: Recent orders with points redeemed and points earned
-- Shows last 50 orders that used points or earned points
SELECT 
    o.id,
    o.order_number,
    o.created_at,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    o.payment_method,
    o.payment_status,
    u.full_name as customer_name,
    u.email as customer_email,
    c.name as cafe_name,
    -- Calculate points value in rupees (1 point = ₹1)
    (o.points_redeemed * 1.0) as points_value_rupees,
    -- Show if order was cancelled
    CASE 
        WHEN o.status = 'cancelled' THEN 'Yes'
        ELSE 'No'
    END as is_cancelled,
    o.cancelled_at,
    o.cancellation_reason
FROM public.orders o
LEFT JOIN public.profiles u ON o.user_id = u.id
LEFT JOIN public.cafes c ON o.cafe_id = c.id
WHERE 
    -- Show orders that used points OR earned points
    (o.points_redeemed > 0 OR o.points_earned > 0)
    -- Show last 30 days
    AND o.created_at >= NOW() - INTERVAL '30 days'
ORDER BY o.created_at DESC
LIMIT 50;

-- =====================================================
-- Query 2: Summary of points usage by status
-- =====================================================
SELECT 
    o.status,
    COUNT(*) as total_orders,
    SUM(o.points_redeemed) as total_points_redeemed,
    SUM(o.points_earned) as total_points_earned,
    SUM(o.points_redeemed * 1.0) as total_points_value_rupees,
    AVG(o.points_redeemed) as avg_points_redeemed,
    AVG(o.points_earned) as avg_points_earned
FROM public.orders o
WHERE 
    (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '30 days'
GROUP BY o.status
ORDER BY total_orders DESC;

-- =====================================================
-- Query 3: Check cancelled orders with points
-- =====================================================
-- This shows cancelled orders and whether points were refunded
SELECT 
    o.id,
    o.order_number,
    o.created_at,
    o.cancelled_at,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    o.payment_method,
    o.payment_status,
    o.cancellation_reason,
    u.full_name as customer_name,
    c.name as cafe_name,
    -- Check cafe loyalty transactions for refunds (current system)
    (
        SELECT COUNT(*)
        FROM public.cafe_loyalty_transactions clt
        WHERE clt.order_id = o.id
        AND clt.transaction_type = 'refund'
    ) as refund_transactions_count
FROM public.orders o
LEFT JOIN public.profiles u ON o.user_id = u.id
LEFT JOIN public.cafes c ON o.cafe_id = c.id
WHERE 
    o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '30 days'
ORDER BY o.cancelled_at DESC
LIMIT 50;

-- =====================================================
-- Query 4: Detailed points transaction history
-- =====================================================
-- Shows all cafe loyalty transactions related to orders with points
SELECT 
    clt.id,
    clt.created_at,
    clt.transaction_type,
    clt.points_change,
    clt.description,
    o.order_number,
    o.status as order_status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    u.full_name as customer_name,
    c.name as cafe_name
FROM public.cafe_loyalty_transactions clt
LEFT JOIN public.orders o ON clt.order_id = o.id
LEFT JOIN public.profiles u ON clt.user_id = u.id
LEFT JOIN public.cafes c ON clt.cafe_id = c.id
WHERE 
    clt.order_id IS NOT NULL
    AND clt.created_at >= NOW() - INTERVAL '30 days'
ORDER BY clt.created_at DESC
LIMIT 100;

-- =====================================================
-- Query 5: Check if points are refunded on cancellation
-- =====================================================
-- This query checks if there's any logic to refund points
-- when orders are cancelled by looking at:
-- 1. Loyalty transactions with refund type
-- 2. Cafe loyalty transactions with refund type
-- 3. Whether cancelled orders have corresponding refund transactions

SELECT 
    'Points Refund Analysis' as analysis_type,
    COUNT(DISTINCT o.id) as cancelled_orders_with_points,
    SUM(o.points_redeemed) as total_points_redeemed_on_cancelled,
    SUM(o.points_earned) as total_points_earned_on_cancelled,
    -- Count refund transactions in cafe_loyalty_transactions (current system)
    (
        SELECT COUNT(*)
        FROM public.cafe_loyalty_transactions clt
        INNER JOIN public.orders o2 ON clt.order_id = o2.id
        WHERE o2.status = 'cancelled'
        AND clt.transaction_type = 'refund'
        AND o2.created_at >= NOW() - INTERVAL '30 days'
    ) as refund_transactions_count
FROM public.orders o
WHERE 
    o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '30 days';

-- =====================================================
-- Query 6: User points balance check
-- =====================================================
-- Shows current points balance for users who had cancelled orders
SELECT 
    u.id,
    u.full_name,
    u.email,
    u.loyalty_points as current_points_balance,
    COUNT(DISTINCT o.id) as cancelled_orders_count,
    SUM(o.points_redeemed) as total_points_redeemed_on_cancelled,
    SUM(o.points_earned) as total_points_earned_on_cancelled
FROM public.profiles u
INNER JOIN public.orders o ON u.id = o.user_id
WHERE 
    o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '30 days'
GROUP BY u.id, u.full_name, u.email, u.loyalty_points
ORDER BY total_points_redeemed_on_cancelled DESC
LIMIT 20;

-- =====================================================
-- ANSWER TO: Do points get refunded when order is cancelled?
-- =====================================================
-- Based on the codebase analysis:
-- 
-- ❌ NO - Points are NOT automatically refunded when orders are cancelled
-- 
-- Evidence:
-- 1. The cancel_order_with_reason function only handles payment refunds
-- 2. There's no logic to refund points_redeemed back to user
-- 3. There's no logic to reverse points_earned from completed orders
-- 4. No refund transaction types found in loyalty_transactions for cancelled orders
--
-- What happens:
-- - If order is cancelled BEFORE completion: 
--   - points_redeemed are NOT refunded (user loses those points)
--   - points_earned are 0 (order never completed)
--
-- - If order is cancelled AFTER completion:
--   - points_earned are NOT reversed (user keeps those points)
--   - This is a potential issue if order was completed then cancelled
--
-- Recommendation:
-- You may want to implement a function to refund points when orders are cancelled,
-- especially for points_redeemed, as users should get those back.

