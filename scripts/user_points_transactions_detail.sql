-- =====================================================
-- USER DETAILED POINTS AND TRANSACTIONS REPORT
-- =====================================================
-- Comprehensive report for user: Aditi Mishra
-- User ID: 25d4818f-a672-4704-bf24-1b35b8eaf24f
-- =====================================================

-- =====================================================
-- Query 1: User Profile Information
-- =====================================================
SELECT 
    '=== USER PROFILE ===' as section,
    u.id,
    u.full_name,
    u.email,
    u.phone,
    u.block,
    u.student_id,
    u.total_orders,
    u.total_spent,
    u.created_at as account_created_at
FROM public.profiles u
WHERE u.id = '25d4818f-a672-4704-bf24-1b35b8eaf24f';

-- =====================================================
-- Query 2: Points Balance by Cafe
-- =====================================================
SELECT 
    '=== POINTS BALANCE BY CAFE ===' as section,
    c.name as cafe_name,
    clp.points as current_points,
    clp.total_spent as total_spent_at_cafe,
    clp.loyalty_level,
    clp.first_order_bonus_awarded,
    clp.monthly_maintenance_spent,
    clp.updated_at as last_updated
FROM public.cafe_loyalty_points clp
INNER JOIN public.cafes c ON clp.cafe_id = c.id
WHERE clp.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY clp.points DESC, c.name;

-- =====================================================
-- Query 3: Total Points Summary
-- =====================================================
SELECT 
    '=== TOTAL POINTS SUMMARY ===' as section,
    COUNT(DISTINCT clp.cafe_id) as cafes_with_points,
    SUM(clp.points) as total_points_all_cafes,
    SUM(clp.total_spent) as total_spent_all_cafes,
    AVG(clp.points) as avg_points_per_cafe,
    MAX(clp.points) as max_points_single_cafe,
    MIN(clp.points) as min_points_single_cafe
FROM public.cafe_loyalty_points clp
WHERE clp.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f';

-- =====================================================
-- Query 4: All Loyalty Transactions (Detailed)
-- =====================================================
SELECT 
    '=== ALL LOYALTY TRANSACTIONS ===' as section,
    clt.id,
    clt.created_at as transaction_date,
    c.name as cafe_name,
    o.order_number,
    clt.transaction_type,
    clt.points_change,
    CASE 
        WHEN clt.points_change > 0 THEN '+' || clt.points_change::TEXT
        ELSE clt.points_change::TEXT
    END as points_change_formatted,
    clt.description,
    o.status as order_status,
    o.total_amount as order_amount
FROM public.cafe_loyalty_transactions clt
LEFT JOIN public.cafes c ON clt.cafe_id = c.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE clt.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY clt.created_at DESC;

-- =====================================================
-- Query 5: Transaction Summary by Type
-- =====================================================
SELECT 
    '=== TRANSACTION SUMMARY BY TYPE ===' as section,
    clt.transaction_type,
    COUNT(*) as transaction_count,
    SUM(clt.points_change) as total_points_change,
    MIN(clt.created_at) as first_transaction,
    MAX(clt.created_at) as last_transaction
FROM public.cafe_loyalty_transactions clt
WHERE clt.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
GROUP BY clt.transaction_type
ORDER BY transaction_count DESC;

-- =====================================================
-- Query 6: Orders with Points Earned/Redeemed
-- =====================================================
SELECT 
    '=== ORDERS WITH POINTS ===' as section,
    o.id,
    o.order_number,
    o.created_at as order_date,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    c.name as cafe_name,
    o.payment_method,
    o.payment_status,
    CASE 
        WHEN o.status = 'completed' THEN '✅ Points Earned'
        WHEN o.status = 'cancelled' THEN '❌ Cancelled'
        WHEN o.points_redeemed > 0 THEN '💰 Points Used'
        ELSE '⏳ Pending'
    END as points_status
FROM public.orders o
INNER JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
ORDER BY o.created_at DESC;

-- =====================================================
-- Query 7: Recent Orders (All)
-- =====================================================
SELECT 
    '=== RECENT ORDERS (ALL) ===' as section,
    o.order_number,
    o.created_at as order_date,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    c.name as cafe_name,
    o.payment_method,
    o.payment_status
FROM public.orders o
INNER JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY o.created_at DESC
LIMIT 50;

-- =====================================================
-- Query 8: Points Activity Timeline
-- =====================================================
SELECT 
    '=== POINTS ACTIVITY TIMELINE ===' as section,
    clt.created_at as date,
    c.name as cafe,
    clt.transaction_type,
    clt.points_change,
    CASE 
        WHEN clt.transaction_type = 'earned' THEN '🟢 Earned'
        WHEN clt.transaction_type = 'redeemed' THEN '🔴 Redeemed'
        WHEN clt.transaction_type = 'refund' THEN '🟡 Refunded'
        WHEN clt.transaction_type = 'first_order_bonus' THEN '⭐ Bonus'
        WHEN clt.transaction_type = 'level_up_bonus' THEN '🎁 Level Up'
        ELSE clt.transaction_type
    END as activity_type,
    clt.description,
    o.order_number
FROM public.cafe_loyalty_transactions clt
LEFT JOIN public.cafes c ON clt.cafe_id = c.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE clt.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY clt.created_at DESC;

-- =====================================================
-- Query 9: Points Statistics
-- =====================================================
SELECT 
    '=== POINTS STATISTICS ===' as section,
    -- Total earned
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned'), 0) as total_points_earned,
    -- Total redeemed
    ABS(COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'redeemed'), 0)) as total_points_redeemed,
    -- Total refunded
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'refund'), 0) as total_points_refunded,
    -- Total bonuses
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type IN ('first_order_bonus', 'level_up_bonus')), 0) as total_bonus_points,
    -- Current balance
    COALESCE(SUM(clp.points), 0) as current_balance,
    -- Transaction counts
    COUNT(*) FILTER (WHERE clt.transaction_type = 'earned') as earned_transactions,
    COUNT(*) FILTER (WHERE clt.transaction_type = 'redeemed') as redeemed_transactions,
    COUNT(*) FILTER (WHERE clt.transaction_type = 'refund') as refund_transactions
FROM public.cafe_loyalty_transactions clt
FULL OUTER JOIN public.cafe_loyalty_points clp ON clt.user_id = clp.user_id
WHERE (clt.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f' OR clp.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f')
GROUP BY clp.user_id;

-- =====================================================
-- Query 10: Orders Summary by Status
-- =====================================================
SELECT 
    '=== ORDERS SUMMARY BY STATUS ===' as section,
    o.status,
    COUNT(*) as order_count,
    SUM(o.total_amount) as total_amount,
    SUM(o.points_redeemed) as total_points_redeemed,
    SUM(o.points_earned) as total_points_earned,
    AVG(o.total_amount) as avg_order_amount
FROM public.orders o
WHERE o.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
GROUP BY o.status
ORDER BY order_count DESC;

