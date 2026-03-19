-- =====================================================
-- CHATKARA USERS WITH POINTS AND TRANSACTION HISTORY
-- =====================================================
-- This script lists all users who have points for Chatkara cafe
-- and shows their complete transaction history
-- =====================================================

-- =====================================================
-- Query 1: Summary - Total Users with Chatkara Points
-- =====================================================
SELECT 
    '=== SUMMARY ===' as section,
    COUNT(DISTINCT clp.user_id) as total_users_with_points,
    SUM(clp.points) as total_points_in_system,
    AVG(clp.points) as avg_points_per_user,
    MAX(clp.points) as max_points,
    MIN(clp.points) as min_points,
    SUM(clp.total_spent) as total_spent_at_chatkara
FROM public.cafe_loyalty_points clp
INNER JOIN public.cafes c ON clp.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
    AND clp.points > 0;

-- =====================================================
-- Query 2: List All Users with Chatkara Points (with Expiry Info)
-- =====================================================
SELECT 
    '=== USERS WITH CHATKARA POINTS ===' as section,
    u.id as user_id,
    u.full_name,
    u.email,
    u.phone,
    u.block,
    u.student_id,
    clp.points as total_points,
    clp.total_spent as total_spent_at_chatkara,
    -- Expiry information
    MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) as earliest_expiry_date,
    CASE 
        WHEN MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) - NOW())) / 86400
        ELSE NULL
    END as days_until_expiry,
    CASE 
        WHEN MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) IS NOT NULL 
            AND MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) <= NOW() + INTERVAL '3 days'
        THEN '⚠️ Expiring Soon'
        WHEN MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) IS NOT NULL
        THEN '✅ Active'
        ELSE '❓ No Expiry Info'
    END as expiry_status,
    clp.loyalty_level,
    clp.first_order_bonus_awarded,
    clp.updated_at as last_updated,
    u.total_orders as user_total_orders,
    u.total_spent as user_total_spent_all_cafes
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = u.id AND clt.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
    AND clp.points > 0
GROUP BY u.id, u.full_name, u.email, u.phone, u.block, u.student_id, clp.points, clp.total_spent, clp.loyalty_level, clp.first_order_bonus_awarded, clp.updated_at, u.total_orders, u.total_spent
ORDER BY clp.points DESC, u.full_name;

-- =====================================================
-- Query 3: Transaction History for All Chatkara Users (with Expiry Dates)
-- =====================================================
SELECT 
    '=== TRANSACTION HISTORY ===' as section,
    u.id as user_id,
    u.full_name,
    u.email,
    clt.created_at as transaction_date,
    clt.transaction_type,
    clt.points_change,
    CASE 
        WHEN clt.points_change > 0 THEN '+' || clt.points_change::TEXT
        ELSE clt.points_change::TEXT
    END as points_change_formatted,
    clt.expiry_date,
    CASE 
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date > NOW() 
        THEN EXTRACT(EPOCH FROM (clt.expiry_date - NOW())) / 86400
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date <= NOW()
        THEN 0
        ELSE NULL
    END as days_until_expiry,
    CASE 
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date <= NOW() THEN '❌ Expired'
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date <= NOW() + INTERVAL '3 days' THEN '⚠️ Expiring Soon'
        WHEN clt.expiry_date IS NOT NULL THEN '✅ Active'
        ELSE 'N/A'
    END as expiry_status,
    clt.description,
    o.order_number,
    o.status as order_status,
    o.total_amount as order_amount,
    o.created_at as order_date
FROM public.cafe_loyalty_transactions clt
INNER JOIN public.cafes c ON clt.cafe_id = c.id
INNER JOIN public.profiles u ON clt.user_id = u.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
ORDER BY u.full_name, clt.created_at DESC;

-- =====================================================
-- Query 4: Transaction Summary by User (with Expiry Info)
-- =====================================================
SELECT 
    '=== TRANSACTION SUMMARY BY USER ===' as section,
    u.id as user_id,
    u.full_name,
    u.email,
    clp.points as total_points,
    -- Expiry information
    MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) as earliest_expiry_date,
    CASE 
        WHEN MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) IS NOT NULL 
        THEN ROUND(EXTRACT(EPOCH FROM (MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) - NOW())) / 86400, 1)
        ELSE NULL
    END as days_until_expiry,
    -- Total earned
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned'), 0) as total_points_earned,
    -- Total redeemed
    ABS(COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'redeemed'), 0)) as total_points_redeemed,
    -- Total refunded
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'refund'), 0) as total_points_refunded,
    -- Total bonuses
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type IN ('first_order_bonus', 'level_up_bonus')), 0) as total_bonus_points,
    -- Transaction counts
    COUNT(*) FILTER (WHERE clt.transaction_type = 'earned') as earned_count,
    COUNT(*) FILTER (WHERE clt.transaction_type = 'redeemed') as redeemed_count,
    COUNT(*) FILTER (WHERE clt.transaction_type = 'refund') as refund_count,
    COUNT(*) as total_transactions,
    MIN(clt.created_at) as first_transaction_date,
    MAX(clt.created_at) as last_transaction_date
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = u.id AND clt.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
    AND clp.points > 0
GROUP BY u.id, u.full_name, u.email, clp.points
ORDER BY clp.points DESC, u.full_name;

-- =====================================================
-- Query 5: Points Expiring Soon (Next 7 Days)
-- =====================================================
SELECT 
    '=== POINTS EXPIRING SOON (NEXT 7 DAYS) ===' as section,
    u.id as user_id,
    u.full_name,
    u.email,
    u.phone,
    clp.points as total_points,
    MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') as earliest_expiry_date,
    ROUND(EXTRACT(EPOCH FROM (MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') - NOW())) / 86400, 1) as days_until_expiry,
    SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW() AND clt.expiry_date <= NOW() + INTERVAL '7 days') as points_expiring
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = u.id AND clt.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
    AND clp.points > 0
    AND EXISTS (
        SELECT 1 FROM public.cafe_loyalty_transactions clt2
        WHERE clt2.user_id = u.id 
        AND clt2.cafe_id = c.id
        AND clt2.transaction_type = 'earned'
        AND clt2.expiry_date > NOW()
        AND clt2.expiry_date <= NOW() + INTERVAL '7 days'
    )
GROUP BY u.id, u.full_name, u.email, u.phone, clp.points
ORDER BY earliest_expiry_date ASC, u.full_name;

-- =====================================================
-- Query 6: Transaction History by Transaction Type
-- =====================================================
SELECT 
    '=== TRANSACTIONS BY TYPE ===' as section,
    clt.transaction_type,
    COUNT(*) as transaction_count,
    SUM(clt.points_change) as total_points_change,
    MIN(clt.created_at) as first_transaction,
    MAX(clt.created_at) as last_transaction
FROM public.cafe_loyalty_transactions clt
INNER JOIN public.cafes c ON clt.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
GROUP BY clt.transaction_type
ORDER BY transaction_count DESC;

-- =====================================================
-- Query 7: Recent Transactions (Last 50) with Expiry
-- =====================================================
SELECT 
    '=== RECENT TRANSACTIONS (LAST 50) ===' as section,
    u.full_name,
    u.email,
    clt.created_at as transaction_date,
    clt.transaction_type,
    clt.points_change,
    CASE 
        WHEN clt.points_change > 0 THEN '+' || clt.points_change::TEXT
        ELSE clt.points_change::TEXT
    END as points_change_formatted,
    clt.expiry_date,
    CASE 
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date > NOW() 
        THEN ROUND(EXTRACT(EPOCH FROM (clt.expiry_date - NOW())) / 86400, 1)
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date <= NOW()
        THEN 0
        ELSE NULL
    END as days_until_expiry,
    clt.description,
    o.order_number,
    o.total_amount as order_amount
FROM public.cafe_loyalty_transactions clt
INNER JOIN public.cafes c ON clt.cafe_id = c.id
INNER JOIN public.profiles u ON clt.user_id = u.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
ORDER BY clt.created_at DESC
LIMIT 50;

-- =====================================================
-- Query 8: Export-Friendly Format (CSV Ready) with Expiry
-- =====================================================
SELECT 
    u.id as "User ID",
    u.full_name as "Full Name",
    u.email as "Email",
    u.phone as "Phone",
    u.block as "Block",
    clp.points as "Total Points",
    clp.total_spent as "Total Spent",
    MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) as "Earliest Expiry Date",
    CASE 
        WHEN MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) IS NOT NULL 
        THEN ROUND(EXTRACT(EPOCH FROM (MIN(clt.expiry_date) FILTER (WHERE clt.transaction_type = 'earned' AND clt.expiry_date > NOW()) - NOW())) / 86400, 1)
        ELSE NULL
    END as "Days Until Expiry",
    clp.loyalty_level as "Loyalty Level",
    COUNT(clt.id) as "Total Transactions",
    COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'earned'), 0) as "Total Points Earned",
    ABS(COALESCE(SUM(clt.points_change) FILTER (WHERE clt.transaction_type = 'redeemed'), 0)) as "Total Points Redeemed",
    MIN(clt.created_at) as "First Transaction",
    MAX(clt.created_at) as "Last Transaction"
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.user_id = u.id AND clt.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
    AND clp.points > 0
GROUP BY u.id, u.full_name, u.email, u.phone, u.block, clp.points, clp.total_spent, clp.loyalty_level
ORDER BY clp.points DESC, u.full_name;

-- =====================================================
-- Query 9: Detailed Transaction History (Export Format) with Expiry
-- =====================================================
SELECT 
    u.full_name as "User Name",
    u.email as "Email",
    clt.created_at as "Transaction Date",
    clt.transaction_type as "Type",
    clt.points_change as "Points Change",
    clt.expiry_date as "Expiry Date",
    CASE 
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date > NOW() 
        THEN ROUND(EXTRACT(EPOCH FROM (clt.expiry_date - NOW())) / 86400, 1)
        WHEN clt.expiry_date IS NOT NULL AND clt.expiry_date <= NOW()
        THEN 0
        ELSE NULL
    END as "Days Until Expiry",
    clt.description as "Description",
    o.order_number as "Order Number",
    o.total_amount as "Order Amount",
    o.status as "Order Status"
FROM public.cafe_loyalty_transactions clt
INNER JOIN public.cafes c ON clt.cafe_id = c.id
INNER JOIN public.profiles u ON clt.user_id = u.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE (LOWER(c.name) LIKE '%chatkara%' OR c.slug = 'chatkara')
ORDER BY u.full_name, clt.created_at DESC;

