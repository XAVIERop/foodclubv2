-- =====================================================
-- SETUP RAZORPAY SPLIT PAYMENTS (ROUTE)
-- =====================================================
-- This script sets up Razorpay Route for split payments
-- Payments will be split at payment time:
-- - Cafe receives: (order_amount - commission - delivery_charge)
-- - Platform receives: (commission + delivery_charge)
-- =====================================================

-- =====================================================
-- STEP 1: ADD RAZORPAY ACCOUNT FIELDS TO CAFES TABLE
-- =====================================================

-- Add Razorpay fund account ID to cafes table
-- This is the fund_account_id from Razorpay (created via Contacts/Fund Accounts API)
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS razorpay_fund_account_id TEXT;

-- Add Razorpay account status
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS razorpay_account_verified BOOLEAN DEFAULT false;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cafes_razorpay_fund_account 
ON public.cafes(razorpay_fund_account_id) 
WHERE razorpay_fund_account_id IS NOT NULL;

-- Add comments
COMMENT ON COLUMN public.cafes.razorpay_fund_account_id IS 
'Razorpay fund account ID for direct settlement. Created via Razorpay Contacts/Fund Accounts API.';

COMMENT ON COLUMN public.cafes.razorpay_account_verified IS 
'Whether the cafe Razorpay account has been verified and is ready for split payments.';

-- =====================================================
-- STEP 2: ADD COMMISSION AND DELIVERY CHARGE TRACKING
-- =====================================================

-- Ensure commission_amount column exists in orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS commission_amount DECIMAL(10,2) DEFAULT 0;

-- Ensure delivery_charge column exists (if not already)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS delivery_charge DECIMAL(10,2) DEFAULT 0;

-- Add comments
COMMENT ON COLUMN public.orders.commission_amount IS 
'Platform commission amount (e.g., 10% for off-campus cafes). This goes to platform account.';

COMMENT ON COLUMN public.orders.delivery_charge IS 
'Delivery charge for the order. This goes to platform account.';

-- =====================================================
-- STEP 3: ADD SPLIT PAYMENT COLUMNS TO ORDERS TABLE
-- =====================================================

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS payment_split_applied BOOLEAN DEFAULT false;

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS cafe_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS platform_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS razorpay_transfer_id TEXT;

-- Add comments
COMMENT ON COLUMN public.orders.payment_split_applied IS 
'Whether payment was split to cafe account using Razorpay Route';

COMMENT ON COLUMN public.orders.cafe_payment_amount IS 
'Amount transferred to cafe account (total - commission - delivery)';

COMMENT ON COLUMN public.orders.platform_payment_amount IS 
'Amount kept by platform (commission + delivery)';

COMMENT ON COLUMN public.orders.razorpay_transfer_id IS 
'Razorpay transfer ID for the split payment';

-- =====================================================
-- STEP 4: CREATE FUNCTION TO CALCULATE SPLIT AMOUNTS
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_payment_split(
    p_order_amount DECIMAL(10,2),
    p_commission_amount DECIMAL(10,2),
    p_delivery_charge DECIMAL(10,2)
)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    v_cafe_amount DECIMAL(10,2);
    v_platform_amount DECIMAL(10,2);
BEGIN
    -- Calculate amounts
    v_platform_amount := COALESCE(p_commission_amount, 0) + COALESCE(p_delivery_charge, 0);
    v_cafe_amount := p_order_amount - v_platform_amount;
    
    -- Ensure cafe amount is not negative
    IF v_cafe_amount < 0 THEN
        v_cafe_amount := 0;
        v_platform_amount := p_order_amount;
    END IF;
    
    RETURN jsonb_build_object(
        'cafe_amount', v_cafe_amount,
        'platform_amount', v_platform_amount,
        'total_amount', p_order_amount,
        'commission', COALESCE(p_commission_amount, 0),
        'delivery_charge', COALESCE(p_delivery_charge, 0)
    );
END;
$$;

COMMENT ON FUNCTION calculate_payment_split IS 
'Calculates payment split: cafe_amount = total - commission - delivery, platform_amount = commission + delivery';

-- =====================================================
-- STEP 4: VERIFY CAFE RAZORPAY ACCOUNTS
-- =====================================================

-- Query to check which cafes have Razorpay accounts set up
SELECT 
    c.id,
    c.name,
    c.razorpay_fund_account_id,
    c.razorpay_account_verified,
    CASE 
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true 
        THEN '✅ Ready for Split Payments'
        WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = false 
        THEN '⚠️ Account Created, Needs Verification'
        ELSE '❌ No Razorpay Account'
    END as split_payment_status
FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;

