-- =====================================================
-- QUICK LIST: All Users with Points > 0
-- =====================================================
-- Simple query to get all users who have points
-- =====================================================

SELECT 
    u.id,
    u.full_name,
    u.email,
    u.phone,
    u.block,
    SUM(clp.points) as total_points,
    COUNT(DISTINCT clp.cafe_id) as cafes_count,
    SUM(clp.total_spent) as total_spent,
    u.total_orders
FROM public.profiles u
INNER JOIN public.cafe_loyalty_points clp ON u.id = clp.user_id
WHERE clp.points > 0
GROUP BY u.id, u.full_name, u.email, u.phone, u.block, u.total_orders
ORDER BY total_points DESC, u.full_name;

