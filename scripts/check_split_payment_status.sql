-- =====================================================
-- QUICK CHECK: SPLIT PAYMENT STATUS
-- =====================================================
-- Run this daily to check if split payments are working
-- =====================================================

-- 1. Cafes ready for split payments
SELECT 
    'CAFES READY' as check_type,
    COUNT(*) as count,
    STRING_AGG(name, ', ' ORDER BY name) as cafe_names
FROM public.cafes
WHERE is_active = true
    AND razorpay_fund_account_id IS NOT NULL
    AND razorpay_account_verified = true;

-- 2. Cafes NOT ready (need setup)
SELECT 
    'CAFES NEEDING SETUP' as check_type,
    COUNT(*) as count,
    STRING_AGG(name, ', ' ORDER BY name) as cafe_names
FROM public.cafes
WHERE is_active = true
    AND (razorpay_fund_account_id IS NULL OR razorpay_account_verified = false);

-- 3. Recent orders with split payments
SELECT 
    'RECENT SPLIT PAYMENTS' as check_type,
    COUNT(*) as orders_with_split,
    SUM(cafe_payment_amount) as total_to_cafes,
    SUM(platform_payment_amount) as total_to_platform,
    COUNT(CASE WHEN payment_split_applied = false AND payment_status = 'paid' THEN 1 END) as orders_without_split
FROM public.orders
WHERE payment_status = 'paid'
    AND created_at >= NOW() - INTERVAL '24 hours';

-- 4. Orders that should have split but don't
SELECT 
    'MISSING SPLITS' as check_type,
    o.order_number,
    o.created_at,
    c.name as cafe_name,
    c.razorpay_account_verified as cafe_has_account,
    o.payment_split_applied,
    o.total_amount
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.payment_status = 'paid'
    AND o.payment_split_applied = false
    AND c.razorpay_fund_account_id IS NOT NULL
    AND c.razorpay_account_verified = true
    AND o.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY o.created_at DESC
LIMIT 10;

