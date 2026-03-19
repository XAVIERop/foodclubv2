-- =====================================================
-- UPDATE CAFE RAZORPAY ACCOUNT
-- =====================================================
-- Use this script to update a cafe's Razorpay fund account ID
-- after creating it via Razorpay API or Dashboard
-- =====================================================

-- Example: Update cafe with Razorpay fund account ID
-- Replace 'cafe-uuid-here' with actual cafe ID
-- Replace 'fa_xxxxxxxxxxxxx' with actual Razorpay fund account ID

UPDATE public.cafes 
SET 
    razorpay_fund_account_id = 'fa_xxxxxxxxxxxxx',  -- Replace with actual fund account ID
    razorpay_account_verified = true,
    updated_at = NOW()
WHERE id = 'cafe-uuid-here';  -- Replace with actual cafe ID

-- Verify the update
SELECT 
    id,
    name,
    razorpay_fund_account_id,
    razorpay_account_verified,
    updated_at
FROM public.cafes
WHERE id = 'cafe-uuid-here';  -- Replace with actual cafe ID

-- =====================================================
-- BULK UPDATE FROM CAFE_BANK_ACCOUNTS TABLE
-- =====================================================
-- If you've already created Razorpay fund accounts and stored
-- them in cafe_bank_accounts table, use this to sync to cafes table

UPDATE public.cafes c
SET 
    razorpay_fund_account_id = cba.razorpay_fund_account_id,
    razorpay_account_verified = cba.is_verified,
    updated_at = NOW()
FROM public.cafe_bank_accounts cba
WHERE c.id = cba.cafe_id
    AND cba.is_active = true
    AND cba.razorpay_fund_account_id IS NOT NULL
    AND (c.razorpay_fund_account_id IS NULL OR c.razorpay_fund_account_id != cba.razorpay_fund_account_id);

-- Verify bulk update
SELECT 
    c.id,
    c.name,
    c.razorpay_fund_account_id as cafe_fund_account_id,
    cba.razorpay_fund_account_id as bank_account_fund_account_id,
    c.razorpay_account_verified,
    CASE 
        WHEN c.razorpay_fund_account_id = cba.razorpay_fund_account_id 
        THEN '✅ Synced'
        ELSE '❌ Mismatch'
    END as sync_status
FROM public.cafes c
INNER JOIN public.cafe_bank_accounts cba ON c.id = cba.cafe_id
WHERE cba.is_active = true
    AND cba.razorpay_fund_account_id IS NOT NULL
ORDER BY c.name;

