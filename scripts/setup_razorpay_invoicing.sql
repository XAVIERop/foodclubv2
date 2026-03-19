-- Setup Razorpay Invoicing
-- Adds columns for customer invoice tracking and commission invoice table

-- 1. Add Razorpay invoice columns to orders table (for customer invoices)
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS razorpay_invoice_id TEXT,
ADD COLUMN IF NOT EXISTS razorpay_invoice_url TEXT;

COMMENT ON COLUMN public.orders.razorpay_invoice_id IS 'Razorpay Invoice ID for customer invoice';
COMMENT ON COLUMN public.orders.razorpay_invoice_url IS 'Short URL to view/download the Razorpay invoice';

-- 2. Add owner contact columns to cafes table (if not exists)
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS owner_name TEXT,
ADD COLUMN IF NOT EXISTS owner_email TEXT,
ADD COLUMN IF NOT EXISTS owner_phone TEXT;

COMMENT ON COLUMN public.cafes.owner_name IS 'Cafe owner full name';
COMMENT ON COLUMN public.cafes.owner_email IS 'Cafe owner email for invoicing';
COMMENT ON COLUMN public.cafes.owner_phone IS 'Cafe owner phone for invoicing';

-- 3. Create commission_invoices table (for cafe billing)
CREATE TABLE IF NOT EXISTS public.commission_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id UUID NOT NULL REFERENCES public.cafes(id),
    razorpay_invoice_id TEXT,
    razorpay_invoice_url TEXT,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_orders INTEGER DEFAULT 0,
    total_revenue DECIMAL(12,2) DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 5.00,
    commission_amount DECIMAL(12,2) DEFAULT 0,
    gst_amount DECIMAL(12,2) DEFAULT 0,
    total_payable DECIMAL(12,2) DEFAULT 0,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'paid', 'cancelled', 'overdue')),
    paid_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_commission_invoices_cafe ON public.commission_invoices(cafe_id);
CREATE INDEX IF NOT EXISTS idx_commission_invoices_period ON public.commission_invoices(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_commission_invoices_status ON public.commission_invoices(status);
CREATE INDEX IF NOT EXISTS idx_orders_razorpay_invoice ON public.orders(razorpay_invoice_id) WHERE razorpay_invoice_id IS NOT NULL;

-- RLS policies for commission_invoices
ALTER TABLE public.commission_invoices ENABLE ROW LEVEL SECURITY;

-- Super admins can see all
CREATE POLICY "Super admins can manage all commission invoices"
ON public.commission_invoices
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND user_type = 'super_admin'
    )
);

-- Cafe owners can see their own
CREATE POLICY "Cafe owners can view their commission invoices"
ON public.commission_invoices
FOR SELECT
USING (
    cafe_id IN (
        SELECT cafe_id FROM public.profiles
        WHERE id = auth.uid() AND user_type = 'cafe_owner'
    )
);

-- Update trigger
CREATE OR REPLACE FUNCTION update_commission_invoices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_commission_invoices_timestamp ON public.commission_invoices;
CREATE TRIGGER update_commission_invoices_timestamp
    BEFORE UPDATE ON public.commission_invoices
    FOR EACH ROW EXECUTE FUNCTION update_commission_invoices_updated_at();

SELECT '✅ Razorpay invoicing setup complete' as status;

