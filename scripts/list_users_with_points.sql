-- =====================================================
-- LIST ALL USERS WITH POINTS > 0
-- =====================================================
-- This query shows all users who have points in the system
-- Points are stored per user per cafe, so we aggregate them
-- =====================================================

-- Query 1: Users with total points across all cafes
SELECT 
    u.id as user_id,
    u.full_name,
    u.email,
    u.phone,
    u.block,
    -- Total points across all cafes
    COALESCE(SUM(clp.points), 0) as total_points,
    -- Number of cafes where user has points
    COUNT(DISTINCT clp.cafe_id) as cafes_with_points,
    -- Total amount spent across all cafes
    COALESCE(SUM(clp.total_spent), 0) as total_spent,
    -- User's total orders
    u.total_orders,
    -- User's overall spending (from profile)
    u.total_spent as profile_total_spent,
    -- Points breakdown by cafe
    STRING_AGG(
        DISTINCT c.name || ': ' || clp.points || ' pts',
        ', '
        ORDER BY c.name || ': ' || clp.points || ' pts'
    ) as points_by_cafe
FROM public.profiles u
LEFT JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
LEFT JOIN public.cafes c ON clp.cafe_id = c.id
WHERE 
    -- Only show users who have points > 0 in at least one cafe
    EXISTS (
        SELECT 1 
        FROM public.cafe_loyalty_points clp2 
        WHERE clp2.user_id = u.id 
        AND clp2.points > 0
    )
GROUP BY u.id, u.full_name, u.email, u.phone, u.block, u.total_orders, u.total_spent
HAVING COALESCE(SUM(clp.points), 0) > 0
ORDER BY total_points DESC, u.full_name;

-- =====================================================
-- Query 2: Detailed breakdown - Points per cafe per user
-- =====================================================
SELECT 
    u.id as user_id,
    u.full_name,
    u.email,
    u.phone,
    c.name as cafe_name,
    clp.points,
    clp.total_spent as cafe_spent,
    clp.loyalty_level,
    clp.updated_at as last_updated
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
INNER JOIN public.cafes c ON clp.cafe_id = c.id
WHERE clp.points > 0
ORDER BY u.full_name, clp.points DESC, c.name;

-- =====================================================
-- Query 3: Summary statistics
-- =====================================================
SELECT 
    'Total Users with Points' as metric,
    COUNT(DISTINCT u.id)::TEXT as value
FROM public.profiles u
WHERE EXISTS (
    SELECT 1 
    FROM public.cafe_loyalty_points clp 
    WHERE clp.user_id = u.id 
    AND clp.points > 0
)
UNION ALL
SELECT 
    'Total Points in System' as metric,
    COALESCE(SUM(clp.points), 0)::TEXT as value
FROM public.cafe_loyalty_points clp
WHERE clp.points > 0
UNION ALL
SELECT 
    'Average Points per User' as metric,
    ROUND(
        COALESCE(SUM(clp.points), 0)::DECIMAL / 
        NULLIF(COUNT(DISTINCT clp.user_id), 0), 
        2
    )::TEXT as value
FROM public.cafe_loyalty_points clp
WHERE clp.points > 0
UNION ALL
SELECT 
    'Users with 100+ Points' as metric,
    COUNT(DISTINCT clp.user_id)::TEXT as value
FROM public.cafe_loyalty_points clp
WHERE clp.points >= 100
UNION ALL
SELECT 
    'Users with 500+ Points' as metric,
    COUNT(DISTINCT clp.user_id)::TEXT as value
FROM public.cafe_loyalty_points clp
WHERE clp.points >= 500;

-- =====================================================
-- Query 4: Top users by total points
-- =====================================================
SELECT 
    ROW_NUMBER() OVER (ORDER BY SUM(clp.points) DESC) as rank,
    u.full_name,
    u.email,
    u.phone,
    SUM(clp.points) as total_points,
    COUNT(DISTINCT clp.cafe_id) as cafes_count,
    SUM(clp.total_spent) as total_spent,
    u.total_orders
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
WHERE clp.points > 0
GROUP BY u.id, u.full_name, u.email, u.phone, u.total_orders
ORDER BY total_points DESC
LIMIT 50;

-- =====================================================
-- Query 5: Export-friendly format (CSV ready)
-- =====================================================
SELECT 
    u.id as "User ID",
    u.full_name as "Full Name",
    u.email as "Email",
    u.phone as "Phone",
    u.block as "Block",
    COALESCE(SUM(clp.points), 0) as "Total Points",
    COUNT(DISTINCT clp.cafe_id) as "Cafes Count",
    COALESCE(SUM(clp.total_spent), 0) as "Total Spent",
    u.total_orders as "Total Orders"
FROM public.profiles u
LEFT JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
WHERE 
    EXISTS (
        SELECT 1 
        FROM public.cafe_loyalty_points clp2 
        WHERE clp2.user_id = u.id 
        AND clp2.points > 0
    )
GROUP BY u.id, u.full_name, u.email, u.phone, u.block, u.total_orders
HAVING COALESCE(SUM(clp.points), 0) > 0
ORDER BY "Total Points" DESC, "Full Name";

