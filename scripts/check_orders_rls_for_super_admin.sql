-- Check RLS policies for orders table and super_admin access
-- This will help diagnose why analytics might be showing wrong data

-- 1. Check if super_admin can view all orders
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'orders'
AND schemaname = 'public'
ORDER BY policyname;

-- 2. Check total orders count (bypassing RLS to see actual data)
SET LOCAL ROLE postgres;
SELECT COUNT(*) as total_orders_all_time FROM public.orders;
SELECT COUNT(*) as total_orders_last_30_days 
FROM public.orders 
WHERE created_at >= NOW() - INTERVAL '30 days';
SELECT COUNT(*) as total_orders_last_7_days 
FROM public.orders 
WHERE created_at >= NOW() - INTERVAL '7 days';
RESET ROLE;

-- 3. Check revenue (bypassing RLS)
SET LOCAL ROLE postgres;
SELECT 
    COUNT(*) as total_orders,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
    SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END) as total_revenue_completed,
    SUM(total_amount) as total_revenue_all_statuses
FROM public.orders 
WHERE created_at >= NOW() - INTERVAL '30 days';
RESET ROLE;

-- 4. Test what a super_admin user can see
-- (This will show if RLS is blocking data)
SELECT 
    'Testing super_admin access' as test,
    COUNT(*) as visible_orders
FROM public.orders
WHERE created_at >= NOW() - INTERVAL '30 days';

-- 5. Check if there are any RLS policies that might restrict super_admin
SELECT 
    'RLS Status' as check_type,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'orders';



