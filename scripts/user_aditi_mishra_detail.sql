-- =====================================================
-- ADITI MISHRA - COMPLETE DETAILS
-- =====================================================
-- User ID: 25d4818f-a672-4704-bf24-1b35b8eaf24f
-- =====================================================

-- 1. User Profile
SELECT 
    'PROFILE' as info_type,
    u.full_name,
    u.email,
    u.phone,
    u.block,
    u.total_orders,
    u.total_spent
FROM public.profiles u
WHERE u.id = '25d4818f-a672-4704-bf24-1b35b8eaf24f';

-- 2. Points by Cafe
SELECT 
    'POINTS BY CAFE' as info_type,
    c.name as cafe,
    clp.points,
    clp.total_spent,
    clp.loyalty_level
FROM public.cafe_loyalty_points clp
JOIN public.cafes c ON clp.cafe_id = c.id
WHERE clp.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY clp.points DESC;

-- 3. All Transactions
SELECT 
    'TRANSACTIONS' as info_type,
    clt.created_at,
    c.name as cafe,
    clt.transaction_type,
    clt.points_change,
    clt.description,
    o.order_number
FROM public.cafe_loyalty_transactions clt
LEFT JOIN public.cafes c ON clt.cafe_id = c.id
LEFT JOIN public.orders o ON clt.order_id = o.id
WHERE clt.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
ORDER BY clt.created_at DESC;

-- 4. Orders with Points
SELECT 
    'ORDERS WITH POINTS' as info_type,
    o.order_number,
    o.created_at,
    o.status,
    o.total_amount,
    o.points_redeemed,
    o.points_earned,
    c.name as cafe
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.user_id = '25d4818f-a672-4704-bf24-1b35b8eaf24f'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
ORDER BY o.created_at DESC;

