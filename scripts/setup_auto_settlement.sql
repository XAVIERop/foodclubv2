-- =====================================================
-- SETUP AUTO-SETTLEMENT SYSTEM
-- =====================================================
-- This script ensures all tables/columns needed for
-- automatic Razorpay Route settlement are in place.
-- Run this in Supabase SQL Editor.
-- =====================================================

-- =====================================================
-- STEP 1: ADD LINKED ACCOUNT ID TO CAFES TABLE
-- =====================================================

-- Razorpay Route linked account ID (acc_xxxx)
-- This is the account created via Razorpay Route API
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS razorpay_linked_account_id TEXT;

-- Razorpay fund account ID (for backward compatibility / payouts)
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS razorpay_fund_account_id TEXT;

-- Whether the cafe's Razorpay account has been verified
ALTER TABLE public.cafes 
ADD COLUMN IF NOT EXISTS razorpay_account_verified BOOLEAN DEFAULT false;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_cafes_razorpay_linked_account 
ON public.cafes(razorpay_linked_account_id) 
WHERE razorpay_linked_account_id IS NOT NULL;

-- =====================================================
-- STEP 2: ADD SPLIT PAYMENT COLUMNS TO ORDERS TABLE
-- =====================================================

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS payment_split_applied BOOLEAN DEFAULT false;

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS cafe_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS platform_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS razorpay_transfer_id TEXT;

-- =====================================================
-- STEP 3: CREATE CAFE BANK ACCOUNTS TABLE (if not exists)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_bank_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    
    -- Bank Account Details
    account_holder_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    ifsc_code TEXT NOT NULL,
    bank_name TEXT,
    
    -- Razorpay IDs
    razorpay_contact_id TEXT,
    razorpay_fund_account_id TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(cafe_id, account_number, ifsc_code)
);

CREATE INDEX IF NOT EXISTS idx_cafe_bank_accounts_cafe_id 
ON public.cafe_bank_accounts(cafe_id) WHERE is_active = true;

-- =====================================================
-- STEP 4: CREATE CAFE PAYOUTS TABLE (if not exists)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_payouts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    payout_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    payout_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    total_order_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_commission DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_delivery_charges DECIMAL(10,2) NOT NULL DEFAULT 0,
    net_payout_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_orders INTEGER NOT NULL DEFAULT 0,
    completed_orders INTEGER NOT NULL DEFAULT 0,
    razorpay_payout_id TEXT UNIQUE,
    razorpay_status TEXT,
    razorpay_failure_reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(cafe_id, payout_period_start, payout_period_end)
);

CREATE INDEX IF NOT EXISTS idx_cafe_payouts_cafe_id ON public.cafe_payouts(cafe_id);
CREATE INDEX IF NOT EXISTS idx_cafe_payouts_status ON public.cafe_payouts(status);

-- =====================================================
-- STEP 5: ENABLE RLS
-- =====================================================

ALTER TABLE public.cafe_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_payouts ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 6: CREATE RLS POLICIES (skip if already exist)
-- =====================================================

DO $$
BEGIN
    -- Policy for cafe_bank_accounts SELECT
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'cafe_bank_accounts' AND policyname = 'cafe_owners_view_bank_accounts') THEN
        EXECUTE 'CREATE POLICY "cafe_owners_view_bank_accounts" ON public.cafe_bank_accounts FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.cafe_id = cafe_bank_accounts.cafe_id
                AND p.user_type = ''cafe_owner''
            )
        )';
    END IF;

    -- Policy for cafe_bank_accounts ALL (super admin)
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'cafe_bank_accounts' AND policyname = 'super_admin_manage_bank_accounts') THEN
        EXECUTE 'CREATE POLICY "super_admin_manage_bank_accounts" ON public.cafe_bank_accounts FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.user_type = ''super_admin''
            )
        ) WITH CHECK (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.user_type = ''super_admin''
            )
        )';
    END IF;

    -- Policy for cafe_payouts SELECT
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'cafe_payouts' AND policyname = 'cafe_owners_view_payouts') THEN
        EXECUTE 'CREATE POLICY "cafe_owners_view_payouts" ON public.cafe_payouts FOR SELECT USING (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.cafe_id = cafe_payouts.cafe_id
                AND p.user_type = ''cafe_owner''
            )
        )';
    END IF;

    -- Policy for cafe_payouts ALL (super admin)
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'cafe_payouts' AND policyname = 'super_admin_manage_payouts') THEN
        EXECUTE 'CREATE POLICY "super_admin_manage_payouts" ON public.cafe_payouts FOR ALL USING (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.user_type = ''super_admin''
            )
        ) WITH CHECK (
            EXISTS (
                SELECT 1 FROM public.profiles p
                WHERE p.id = auth.uid()
                AND p.user_type = ''super_admin''
            )
        )';
    END IF;
END $$;

-- =====================================================
-- STEP 7: GRANT PERMISSIONS
-- =====================================================

GRANT SELECT, INSERT, UPDATE ON public.cafe_bank_accounts TO authenticated;
GRANT SELECT ON public.cafe_payouts TO authenticated;

-- =====================================================
-- VERIFICATION
-- =====================================================

SELECT '✅ Auto-settlement system ready!' as status;

-- Check cafe readiness:
SELECT 
    c.id,
    c.name,
    c.razorpay_linked_account_id,
    c.razorpay_account_verified,
    CASE 
        WHEN c.razorpay_linked_account_id IS NOT NULL AND c.razorpay_account_verified = true 
        THEN '✅ Ready for auto-settlement'
        WHEN c.razorpay_linked_account_id IS NOT NULL 
        THEN '⚠️ Account created, pending verification'
        ELSE '❌ No Razorpay account'
    END as settlement_status
FROM public.cafes c
WHERE c.is_active = true
ORDER BY c.name;


