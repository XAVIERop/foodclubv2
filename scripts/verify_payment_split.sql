-- =====================================================
-- VERIFY PAYMENT SPLIT CALCULATION
-- =====================================================
-- This query shows how payments are split:
-- - Platform gets: Commission + Delivery Charge
-- - Cafe gets: Total Amount - Commission - Delivery Charge
-- =====================================================

-- Query 1: Verify split calculation for recent orders
SELECT 
    'SPLIT VERIFICATION' as query_type,
    o.order_number,
    o.created_at,
    o.total_amount,
    COALESCE(o.commission_amount, 0) as commission,
    COALESCE(o.delivery_charge, 0) as delivery_charge,
    -- Platform amount (what goes to your bank)
    (COALESCE(o.commission_amount, 0) + COALESCE(o.delivery_charge, 0)) as platform_amount,
    -- Cafe amount (what goes to cafe bank)
    (o.total_amount - COALESCE(o.commission_amount, 0) - COALESCE(o.delivery_charge, 0)) as cafe_amount,
    -- Verify: platform + cafe = total
    CASE 
        WHEN ROUND(
            (COALESCE(o.commission_amount, 0) + COALESCE(o.delivery_charge, 0)) + 
            (o.total_amount - COALESCE(o.commission_amount, 0) - COALESCE(o.delivery_charge, 0)),
            2
        ) = ROUND(o.total_amount, 2)
        THEN '✅ Correct'
        ELSE '❌ Mismatch'
    END as split_verification,
    o.payment_split_applied,
    c.name as cafe_name
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.payment_status = 'paid'
ORDER BY o.created_at DESC
LIMIT 20;

-- Query 2: Summary of split payments
SELECT 
    'SPLIT SUMMARY' as query_type,
    COUNT(*) as total_orders,
    SUM(o.total_amount) as total_revenue,
    SUM(COALESCE(o.commission_amount, 0)) as total_commission,
    SUM(COALESCE(o.delivery_charge, 0)) as total_delivery_charge,
    -- Total platform earnings (your bank)
    SUM(COALESCE(o.commission_amount, 0) + COALESCE(o.delivery_charge, 0)) as total_platform_amount,
    -- Total cafe earnings
    SUM(o.total_amount - COALESCE(o.commission_amount, 0) - COALESCE(o.delivery_charge, 0)) as total_cafe_amount,
    COUNT(CASE WHEN o.payment_split_applied = true THEN 1 END) as orders_with_split_applied
FROM public.orders o
WHERE o.payment_status = 'paid'
    AND o.created_at >= NOW() - INTERVAL '30 days';

-- Query 3: Orders with split payment details
SELECT 
    'SPLIT PAYMENT DETAILS' as query_type,
    o.order_number,
    o.created_at,
    o.total_amount,
    o.commission_amount,
    o.delivery_charge,
    o.cafe_payment_amount,
    o.platform_payment_amount,
    o.payment_split_applied,
    o.razorpay_transfer_id,
    c.name as cafe_name,
    CASE 
        WHEN o.payment_split_applied = true THEN '✅ Split Applied'
        WHEN o.cafe_payment_amount IS NOT NULL THEN '⚠️ Amount Calculated, Split Pending'
        ELSE '❌ No Split'
    END as split_status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.payment_status = 'paid'
    AND (o.payment_split_applied = true OR o.cafe_payment_amount IS NOT NULL)
ORDER BY o.created_at DESC
LIMIT 20;

-- Query 4: Verify calculation matches stored values
SELECT 
    'CALCULATION VERIFICATION' as query_type,
    o.order_number,
    o.total_amount,
    -- Calculated values
    (COALESCE(o.commission_amount, 0) + COALESCE(o.delivery_charge, 0)) as calculated_platform,
    (o.total_amount - COALESCE(o.commission_amount, 0) - COALESCE(o.delivery_charge, 0)) as calculated_cafe,
    -- Stored values
    o.platform_payment_amount as stored_platform,
    o.cafe_payment_amount as stored_cafe,
    -- Verification
    CASE 
        WHEN o.payment_split_applied = true 
            AND ROUND((COALESCE(o.commission_amount, 0) + COALESCE(o.delivery_charge, 0)), 2) = ROUND(COALESCE(o.platform_payment_amount, 0), 2)
            AND ROUND((o.total_amount - COALESCE(o.commission_amount, 0) - COALESCE(o.delivery_charge, 0)), 2) = ROUND(COALESCE(o.cafe_payment_amount, 0), 2)
        THEN '✅ Match'
        ELSE '❌ Mismatch'
    END as verification
FROM public.orders o
WHERE o.payment_split_applied = true
ORDER BY o.created_at DESC
LIMIT 20;

