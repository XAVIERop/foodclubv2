-- =====================================================
-- SETUP RAZORPAY ACCOUNTS FOR ALL CAFES
-- =====================================================
-- This script helps you identify which cafes need
-- Razorpay accounts set up for split payments
-- =====================================================

-- Query 1: List all cafes and their Razorpay account status
SELECT 
    'CAFE RAZORPAY STATUS' as query_type,
    c.id,
    c.name,
    c.phone,
    c.email,
    c.razorpay_fund_account_id,
    c.razorpay_account_verified,
    CASE 
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true 
        THEN '✅ Ready for Split Payments'
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = false 
        THEN '⚠️ Account Created, Needs Verification'
        ELSE '❌ No Razorpay Account - Needs Setup'
    END as status,
    -- Count of paid orders (to prioritize cafes with more orders)
    (
        SELECT COUNT(*) 
        FROM public.orders o 
        WHERE o.cafe_id = c.id 
        AND o.payment_status = 'paid'
        AND o.created_at >= NOW() - INTERVAL '30 days'
    ) as recent_paid_orders
FROM public.cafes c
WHERE c.is_active = true
ORDER BY 
    CASE 
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true THEN 1
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = false THEN 2
        ELSE 3
    END,
    recent_paid_orders DESC;

-- Query 2: Cafes that need Razorpay accounts (priority list)
SELECT 
    'CAFES NEEDING SETUP' as query_type,
    c.id as cafe_id,
    c.name as cafe_name,
    c.phone,
    c.email,
    -- Check if they have bank account details in cafe_bank_accounts
    (
        SELECT COUNT(*) 
        FROM public.cafe_bank_accounts cba 
        WHERE cba.cafe_id = c.id 
        AND cba.is_active = true
    ) as has_bank_account_details,
    -- Get bank account details if available
    (
        SELECT jsonb_agg(
            jsonb_build_object(
                'account_holder_name', account_holder_name,
                'account_number', account_number,
                'ifsc_code', ifsc_code,
                'bank_name', bank_name,
                'razorpay_fund_account_id', razorpay_fund_account_id,
                'is_verified', is_verified
            )
        )
        FROM public.cafe_bank_accounts cba
        WHERE cba.cafe_id = c.id
        AND cba.is_active = true
    ) as bank_accounts,
    -- Recent order count
    (
        SELECT COUNT(*) 
        FROM public.orders o 
        WHERE o.cafe_id = c.id 
        AND o.payment_status = 'paid'
        AND o.created_at >= NOW() - INTERVAL '30 days'
    ) as recent_paid_orders,
    -- Total revenue (last 30 days)
    (
        SELECT COALESCE(SUM(o.total_amount), 0)
        FROM public.orders o 
        WHERE o.cafe_id = c.id 
        AND o.payment_status = 'paid'
        AND o.created_at >= NOW() - INTERVAL '30 days'
    ) as recent_revenue
FROM public.cafes c
WHERE c.is_active = true
    AND (c.razorpay_fund_account_id IS NULL OR c.razorpay_account_verified = false)
ORDER BY recent_paid_orders DESC, recent_revenue DESC;

-- Query 3: Summary statistics
SELECT 
    'SETUP SUMMARY' as query_type,
    COUNT(*) as total_active_cafes,
    COUNT(CASE WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true THEN 1 END) as cafes_ready_for_split,
    COUNT(CASE WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = false THEN 1 END) as cafes_pending_verification,
    COUNT(CASE WHEN c.razorpay_fund_account_id IS NULL THEN 1 END) as cafes_needing_setup,
    -- Percentage ready
    ROUND(
        COUNT(CASE WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(*), 0) * 100, 
        2
    ) as percent_ready
FROM public.cafes c
WHERE c.is_active = true;

-- Query 4: Cafes with bank account details but no Razorpay account
-- These are ready to create Razorpay fund accounts
SELECT 
    'READY FOR RAZORPAY SETUP' as query_type,
    c.id as cafe_id,
    c.name as cafe_name,
    cba.account_holder_name,
    cba.account_number,
    cba.ifsc_code,
    cba.bank_name,
    cba.razorpay_contact_id,
    cba.razorpay_fund_account_id,
    cba.is_verified as bank_account_verified,
    c.razorpay_account_verified as cafe_razorpay_verified
FROM public.cafes c
INNER JOIN public.cafe_bank_accounts cba ON c.id = cba.cafe_id
WHERE c.is_active = true
    AND cba.is_active = true
    AND (c.razorpay_fund_account_id IS NULL OR c.razorpay_account_verified = false)
ORDER BY c.name;

