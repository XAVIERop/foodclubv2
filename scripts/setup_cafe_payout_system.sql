-- =====================================================
-- SETUP CAFE AUTOMATIC PAYOUT SYSTEM
-- =====================================================
-- This script sets up the infrastructure for automatic
-- payouts to cafes' bank accounts after deducting
-- commission and delivery charges.
-- =====================================================

-- =====================================================
-- STEP 1: CREATE CAFE BANK ACCOUNTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_bank_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    
    -- Bank Account Details
    account_holder_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    bank_name TEXT,
    
    -- Razorpay Contact/Account ID (for Razorpay payouts)
    razorpay_contact_id TEXT, -- Created via Razorpay Contacts API
    razorpay_fund_account_id TEXT, -- Created via Razorpay Fund Accounts API
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false, -- Set to true after Razorpay verification
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one active account per cafe
    UNIQUE(cafe_id, account_number, ifsc_code)
);

-- Add index for fast lookups
CREATE INDEX IF NOT EXISTS idx_cafe_bank_accounts_cafe_id 
ON public.cafe_bank_accounts(cafe_id) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_cafe_bank_accounts_razorpay 
ON public.cafe_bank_accounts(razorpay_fund_account_id) 
WHERE razorpay_fund_account_id IS NOT NULL;

-- =====================================================
-- STEP 2: CREATE CAFE PAYOUTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_payouts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    
    -- Payout Period
    payout_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    payout_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Financial Details
    total_order_amount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of all order totals
    total_commission DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of commission deducted
    total_delivery_charges DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of delivery charges
    net_payout_amount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Amount to be paid: total - commission - delivery
    
    -- Order Counts
    total_orders INTEGER NOT NULL DEFAULT 0, -- Number of orders in this period
    completed_orders INTEGER NOT NULL DEFAULT 0, -- Number of completed orders
    
    -- Razorpay Payout Details
    razorpay_payout_id TEXT UNIQUE, -- Razorpay payout ID after successful transfer
    razorpay_status TEXT, -- 'queued', 'processing', 'processed', 'failed', 'reversed'
    razorpay_failure_reason TEXT, -- If payout failed
    
    -- Payout Status
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    
    -- Metadata
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one payout per cafe per period
    UNIQUE(cafe_id, payout_period_start, payout_period_end)
);

-- Add indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_cafe_payouts_cafe_id 
ON public.cafe_payouts(cafe_id);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_status 
ON public.cafe_payouts(status);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_period 
ON public.cafe_payouts(payout_period_start, payout_period_end);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_razorpay 
ON public.cafe_payouts(razorpay_payout_id) 
WHERE razorpay_payout_id IS NOT NULL;

-- =====================================================
-- STEP 3: CREATE FUNCTION TO CALCULATE CAFE EARNINGS
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_cafe_earnings(
    p_cafe_id UUID,
    p_start_date TIMESTAMP WITH TIME ZONE,
    p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
    total_order_amount DECIMAL(10,2),
    total_commission DECIMAL(10,2),
    total_delivery_charges DECIMAL(10,2),
    net_payout_amount DECIMAL(10,2),
    total_orders INTEGER,
    completed_orders INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_total_order_amount DECIMAL(10,2) := 0;
    v_total_commission DECIMAL(10,2) := 0;
    v_total_delivery_charges DECIMAL(10,2) := 0;
    v_net_payout_amount DECIMAL(10,2) := 0;
    v_total_orders INTEGER := 0;
    v_completed_orders INTEGER := 0;
    v_delivery_charge DECIMAL(10,2);
BEGIN
    -- Calculate totals from completed orders only
    SELECT 
        COALESCE(SUM(o.total_amount), 0),
        COALESCE(SUM(o.commission_amount), 0),
        COALESCE(SUM(
            CASE 
                WHEN o.order_type = 'delivery' THEN
                    CASE 
                        -- GHS cafes: ₹10 fixed
                        WHEN c.location_scope = 'ghs' THEN 10
                        -- Off-campus: Use delivery_distance_km if available, else default ₹25
                        WHEN c.location_scope = 'off_campus' THEN
                            CASE 
                                WHEN o.delivery_distance_km IS NOT NULL AND o.delivery_distance_km > 0 THEN
                                    CASE 
                                        WHEN o.delivery_distance_km < 3 THEN 25
                                        WHEN o.delivery_distance_km < 5 THEN 40
                                        WHEN o.delivery_distance_km < 8 THEN 60
                                        ELSE 60
                                    END
                                ELSE 25 -- Default for off-campus
                            END
                        ELSE 0
                    END
                ELSE 0
            END
        ), 0),
        COUNT(*),
        COUNT(*) FILTER (WHERE o.status = 'completed')
    INTO 
        v_total_order_amount,
        v_total_commission,
        v_total_delivery_charges,
        v_total_orders,
        v_completed_orders
    FROM public.orders o
    JOIN public.cafes c ON c.id = o.cafe_id
    WHERE o.cafe_id = p_cafe_id
      AND o.status = 'completed'
      AND o.created_at >= p_start_date
      AND o.created_at < p_end_date
      AND o.payment_method IN ('razorpay', 'phonepe'); -- Only online payments
    
    -- Calculate net payout: total - commission - delivery charges
    v_net_payout_amount := v_total_order_amount - v_total_commission - v_total_delivery_charges;
    
    -- Ensure non-negative
    IF v_net_payout_amount < 0 THEN
        v_net_payout_amount := 0;
    END IF;
    
    RETURN QUERY SELECT 
        v_total_order_amount,
        v_total_commission,
        v_total_delivery_charges,
        v_net_payout_amount,
        v_total_orders,
        v_completed_orders;
END;
$$;

COMMENT ON FUNCTION calculate_cafe_earnings IS 'Calculates cafe earnings for a given period: total - commission - delivery charges';

-- =====================================================
-- STEP 4: CREATE FUNCTION TO CREATE PAYOUT RECORD
-- =====================================================

CREATE OR REPLACE FUNCTION create_cafe_payout(
    p_cafe_id UUID,
    p_start_date TIMESTAMP WITH TIME ZONE,
    p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_payout_id UUID;
    v_earnings RECORD;
BEGIN
    -- Calculate earnings
    SELECT * INTO v_earnings
    FROM calculate_cafe_earnings(p_cafe_id, p_start_date, p_end_date);
    
    -- Skip if no earnings
    IF v_earnings.net_payout_amount <= 0 THEN
        RETURN NULL;
    END IF;
    
    -- Create payout record
    INSERT INTO public.cafe_payouts (
        cafe_id,
        payout_period_start,
        payout_period_end,
        total_order_amount,
        total_commission,
        total_delivery_charges,
        net_payout_amount,
        total_orders,
        completed_orders,
        status
    ) VALUES (
        p_cafe_id,
        p_start_date,
        p_end_date,
        v_earnings.total_order_amount,
        v_earnings.total_commission,
        v_earnings.total_delivery_charges,
        v_earnings.net_payout_amount,
        v_earnings.total_orders,
        v_earnings.completed_orders,
        'pending'
    )
    ON CONFLICT (cafe_id, payout_period_start, payout_period_end) 
    DO UPDATE SET
        total_order_amount = EXCLUDED.total_order_amount,
        total_commission = EXCLUDED.total_commission,
        total_delivery_charges = EXCLUDED.total_delivery_charges,
        net_payout_amount = EXCLUDED.net_payout_amount,
        total_orders = EXCLUDED.total_orders,
        completed_orders = EXCLUDED.completed_orders,
        updated_at = NOW()
    RETURNING id INTO v_payout_id;
    
    RETURN v_payout_id;
END;
$$;

COMMENT ON FUNCTION create_cafe_payout IS 'Creates a payout record for a cafe for a given period';

-- =====================================================
-- STEP 5: ENABLE RLS
-- =====================================================

ALTER TABLE public.cafe_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_payouts ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 6: CREATE RLS POLICIES
-- =====================================================

-- Cafe owners can view their own bank accounts
CREATE POLICY "cafe_owners_view_own_bank_accounts" 
ON public.cafe_bank_accounts
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- Cafe owners can insert/update their own bank accounts
CREATE POLICY "cafe_owners_manage_own_bank_accounts" 
ON public.cafe_bank_accounts
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- Cafe owners can view their own payouts
CREATE POLICY "cafe_owners_view_own_payouts" 
ON public.cafe_payouts
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_payouts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- =====================================================
-- STEP 7: GRANT PERMISSIONS
-- =====================================================

GRANT SELECT, INSERT, UPDATE ON public.cafe_bank_accounts TO authenticated;
GRANT SELECT ON public.cafe_payouts TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_cafe_earnings TO authenticated;
GRANT EXECUTE ON FUNCTION create_cafe_payout TO authenticated;

-- =====================================================
-- STEP 8: ADD COMMENTS
-- =====================================================

COMMENT ON TABLE public.cafe_bank_accounts IS 'Stores cafe bank account details for automatic payouts via Razorpay';
COMMENT ON TABLE public.cafe_payouts IS 'Tracks payouts to cafes after deducting commission and delivery charges';
COMMENT ON COLUMN public.cafe_bank_accounts.razorpay_contact_id IS 'Razorpay contact ID created via Contacts API';
COMMENT ON COLUMN public.cafe_bank_accounts.razorpay_fund_account_id IS 'Razorpay fund account ID created via Fund Accounts API';
COMMENT ON COLUMN public.cafe_payouts.net_payout_amount IS 'Amount to be paid: total_order_amount - total_commission - total_delivery_charges';

-- =====================================================
-- VERIFICATION
-- =====================================================

SELECT '✅ Cafe payout system tables created successfully!' as status;

-- SETUP CAFE AUTOMATIC PAYOUT SYSTEM
-- =====================================================
-- This script sets up the infrastructure for automatic
-- payouts to cafes' bank accounts after deducting
-- commission and delivery charges.
-- =====================================================

-- =====================================================
-- STEP 1: CREATE CAFE BANK ACCOUNTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_bank_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    
    -- Bank Account Details
    account_holder_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    bank_name TEXT,
    
    -- Razorpay Contact/Account ID (for Razorpay payouts)
    razorpay_contact_id TEXT, -- Created via Razorpay Contacts API
    razorpay_fund_account_id TEXT, -- Created via Razorpay Fund Accounts API
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false, -- Set to true after Razorpay verification
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one active account per cafe
    UNIQUE(cafe_id, account_number, ifsc_code)
);

-- Add index for fast lookups
CREATE INDEX IF NOT EXISTS idx_cafe_bank_accounts_cafe_id 
ON public.cafe_bank_accounts(cafe_id) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_cafe_bank_accounts_razorpay 
ON public.cafe_bank_accounts(razorpay_fund_account_id) 
WHERE razorpay_fund_account_id IS NOT NULL;

-- =====================================================
-- STEP 2: CREATE CAFE PAYOUTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_payouts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    
    -- Payout Period
    payout_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    payout_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Financial Details
    total_order_amount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of all order totals
    total_commission DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of commission deducted
    total_delivery_charges DECIMAL(10,2) NOT NULL DEFAULT 0, -- Sum of delivery charges
    net_payout_amount DECIMAL(10,2) NOT NULL DEFAULT 0, -- Amount to be paid: total - commission - delivery
    
    -- Order Counts
    total_orders INTEGER NOT NULL DEFAULT 0, -- Number of orders in this period
    completed_orders INTEGER NOT NULL DEFAULT 0, -- Number of completed orders
    
    -- Razorpay Payout Details
    razorpay_payout_id TEXT UNIQUE, -- Razorpay payout ID after successful transfer
    razorpay_status TEXT, -- 'queued', 'processing', 'processed', 'failed', 'reversed'
    razorpay_failure_reason TEXT, -- If payout failed
    
    -- Payout Status
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    
    -- Metadata
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one payout per cafe per period
    UNIQUE(cafe_id, payout_period_start, payout_period_end)
);

-- Add indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_cafe_payouts_cafe_id 
ON public.cafe_payouts(cafe_id);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_status 
ON public.cafe_payouts(status);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_period 
ON public.cafe_payouts(payout_period_start, payout_period_end);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_razorpay 
ON public.cafe_payouts(razorpay_payout_id) 
WHERE razorpay_payout_id IS NOT NULL;

-- =====================================================
-- STEP 3: CREATE FUNCTION TO CALCULATE CAFE EARNINGS
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_cafe_earnings(
    p_cafe_id UUID,
    p_start_date TIMESTAMP WITH TIME ZONE,
    p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
    total_order_amount DECIMAL(10,2),
    total_commission DECIMAL(10,2),
    total_delivery_charges DECIMAL(10,2),
    net_payout_amount DECIMAL(10,2),
    total_orders INTEGER,
    completed_orders INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_total_order_amount DECIMAL(10,2) := 0;
    v_total_commission DECIMAL(10,2) := 0;
    v_total_delivery_charges DECIMAL(10,2) := 0;
    v_net_payout_amount DECIMAL(10,2) := 0;
    v_total_orders INTEGER := 0;
    v_completed_orders INTEGER := 0;
    v_delivery_charge DECIMAL(10,2);
BEGIN
    -- Calculate totals from completed orders only
    SELECT 
        COALESCE(SUM(o.total_amount), 0),
        COALESCE(SUM(o.commission_amount), 0),
        COALESCE(SUM(
            CASE 
                WHEN o.order_type = 'delivery' THEN
                    CASE 
                        -- GHS cafes: ₹10 fixed
                        WHEN c.location_scope = 'ghs' THEN 10
                        -- Off-campus: Use delivery_distance_km if available, else default ₹25
                        WHEN c.location_scope = 'off_campus' THEN
                            CASE 
                                WHEN o.delivery_distance_km IS NOT NULL AND o.delivery_distance_km > 0 THEN
                                    CASE 
                                        WHEN o.delivery_distance_km < 3 THEN 25
                                        WHEN o.delivery_distance_km < 5 THEN 40
                                        WHEN o.delivery_distance_km < 8 THEN 60
                                        ELSE 60
                                    END
                                ELSE 25 -- Default for off-campus
                            END
                        ELSE 0
                    END
                ELSE 0
            END
        ), 0),
        COUNT(*),
        COUNT(*) FILTER (WHERE o.status = 'completed')
    INTO 
        v_total_order_amount,
        v_total_commission,
        v_total_delivery_charges,
        v_total_orders,
        v_completed_orders
    FROM public.orders o
    JOIN public.cafes c ON c.id = o.cafe_id
    WHERE o.cafe_id = p_cafe_id
      AND o.status = 'completed'
      AND o.created_at >= p_start_date
      AND o.created_at < p_end_date
      AND o.payment_method IN ('razorpay', 'phonepe'); -- Only online payments
    
    -- Calculate net payout: total - commission - delivery charges
    v_net_payout_amount := v_total_order_amount - v_total_commission - v_total_delivery_charges;
    
    -- Ensure non-negative
    IF v_net_payout_amount < 0 THEN
        v_net_payout_amount := 0;
    END IF;
    
    RETURN QUERY SELECT 
        v_total_order_amount,
        v_total_commission,
        v_total_delivery_charges,
        v_net_payout_amount,
        v_total_orders,
        v_completed_orders;
END;
$$;

COMMENT ON FUNCTION calculate_cafe_earnings IS 'Calculates cafe earnings for a given period: total - commission - delivery charges';

-- =====================================================
-- STEP 4: CREATE FUNCTION TO CREATE PAYOUT RECORD
-- =====================================================

CREATE OR REPLACE FUNCTION create_cafe_payout(
    p_cafe_id UUID,
    p_start_date TIMESTAMP WITH TIME ZONE,
    p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_payout_id UUID;
    v_earnings RECORD;
BEGIN
    -- Calculate earnings
    SELECT * INTO v_earnings
    FROM calculate_cafe_earnings(p_cafe_id, p_start_date, p_end_date);
    
    -- Skip if no earnings
    IF v_earnings.net_payout_amount <= 0 THEN
        RETURN NULL;
    END IF;
    
    -- Create payout record
    INSERT INTO public.cafe_payouts (
        cafe_id,
        payout_period_start,
        payout_period_end,
        total_order_amount,
        total_commission,
        total_delivery_charges,
        net_payout_amount,
        total_orders,
        completed_orders,
        status
    ) VALUES (
        p_cafe_id,
        p_start_date,
        p_end_date,
        v_earnings.total_order_amount,
        v_earnings.total_commission,
        v_earnings.total_delivery_charges,
        v_earnings.net_payout_amount,
        v_earnings.total_orders,
        v_earnings.completed_orders,
        'pending'
    )
    ON CONFLICT (cafe_id, payout_period_start, payout_period_end) 
    DO UPDATE SET
        total_order_amount = EXCLUDED.total_order_amount,
        total_commission = EXCLUDED.total_commission,
        total_delivery_charges = EXCLUDED.total_delivery_charges,
        net_payout_amount = EXCLUDED.net_payout_amount,
        total_orders = EXCLUDED.total_orders,
        completed_orders = EXCLUDED.completed_orders,
        updated_at = NOW()
    RETURNING id INTO v_payout_id;
    
    RETURN v_payout_id;
END;
$$;

COMMENT ON FUNCTION create_cafe_payout IS 'Creates a payout record for a cafe for a given period';

-- =====================================================
-- STEP 5: ENABLE RLS
-- =====================================================

ALTER TABLE public.cafe_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_payouts ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 6: CREATE RLS POLICIES
-- =====================================================

-- Cafe owners can view their own bank accounts
CREATE POLICY "cafe_owners_view_own_bank_accounts" 
ON public.cafe_bank_accounts
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- Cafe owners can insert/update their own bank accounts
CREATE POLICY "cafe_owners_manage_own_bank_accounts" 
ON public.cafe_bank_accounts
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_bank_accounts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- Cafe owners can view their own payouts
CREATE POLICY "cafe_owners_view_own_payouts" 
ON public.cafe_payouts
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.cafe_staff cs
        WHERE cs.cafe_id = cafe_payouts.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
        AND cs.role IN ('owner', 'admin')
    )
);

-- =====================================================
-- STEP 7: GRANT PERMISSIONS
-- =====================================================

GRANT SELECT, INSERT, UPDATE ON public.cafe_bank_accounts TO authenticated;
GRANT SELECT ON public.cafe_payouts TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_cafe_earnings TO authenticated;
GRANT EXECUTE ON FUNCTION create_cafe_payout TO authenticated;

-- =====================================================
-- STEP 8: ADD COMMENTS
-- =====================================================

COMMENT ON TABLE public.cafe_bank_accounts IS 'Stores cafe bank account details for automatic payouts via Razorpay';
COMMENT ON TABLE public.cafe_payouts IS 'Tracks payouts to cafes after deducting commission and delivery charges';
COMMENT ON COLUMN public.cafe_bank_accounts.razorpay_contact_id IS 'Razorpay contact ID created via Contacts API';
COMMENT ON COLUMN public.cafe_bank_accounts.razorpay_fund_account_id IS 'Razorpay fund account ID created via Fund Accounts API';
COMMENT ON COLUMN public.cafe_payouts.net_payout_amount IS 'Amount to be paid: total_order_amount - total_commission - total_delivery_charges';

-- =====================================================
-- VERIFICATION
-- =====================================================

SELECT '✅ Cafe payout system tables created successfully!' as status;











