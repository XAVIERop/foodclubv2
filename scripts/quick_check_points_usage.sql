-- =====================================================
-- QUICK CHECK: Recent Orders with Points Usage
-- =====================================================
-- Simple query to see recent orders where points were used
-- and how many points were earned
-- =====================================================

SELECT 
    o.order_number,
    o.created_at::date as order_date,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    o.payment_method,
    CASE 
        WHEN o.status = 'cancelled' THEN '⚠️ CANCELLED'
        WHEN o.status = 'completed' THEN '✅ COMPLETED'
        ELSE o.status
    END as order_status,
    u.full_name as customer,
    c.name as cafe
FROM public.orders o
LEFT JOIN public.profiles u ON o.user_id = u.id
LEFT JOIN public.cafes c ON o.cafe_id = c.id
WHERE 
    (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '7 days'  -- Last 7 days
ORDER BY o.created_at DESC
LIMIT 30;

-- =====================================================
-- Summary: Points Usage by Status
-- =====================================================
SELECT 
    o.status,
    COUNT(*) as orders,
    SUM(o.points_redeemed) as total_points_used,
    SUM(o.points_earned) as total_points_earned,
    ROUND(AVG(o.points_redeemed), 1) as avg_points_used,
    ROUND(AVG(o.points_earned), 1) as avg_points_earned
FROM public.orders o
WHERE 
    (o.points_redeemed > 0 OR o.points_earned > 0)
    AND o.created_at >= NOW() - INTERVAL '7 days'
GROUP BY o.status
ORDER BY orders DESC;

