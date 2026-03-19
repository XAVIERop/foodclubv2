-- =====================================================
-- 🎟️ CREATE COUPONS TABLE
-- =====================================================
-- This script creates the coupons table if it doesn't exist
-- Required before generating coupon codes
-- =====================================================

-- Create coupons table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL,
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_discount DECIMAL(10,2),
  is_active BOOLEAN NOT NULL DEFAULT true,
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,
  location_scope TEXT CHECK (location_scope IN ('ghs', 'off_campus', 'all')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create order_coupons table if it doesn't exist (to track applied coupons)
CREATE TABLE IF NOT EXISTS public.order_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  discount_amount DECIMAL(10,2) NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(order_id, coupon_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_coupons_location_scope ON public.coupons(location_scope) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_coupons_active ON public.coupons(is_active, valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_order_coupons_order_id ON public.order_coupons(order_id);
CREATE INDEX IF NOT EXISTS idx_order_coupons_coupon_id ON public.order_coupons(coupon_id);

-- Enable Row Level Security
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_coupons ENABLE ROW LEVEL SECURITY;

-- RLS Policies for coupons
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
CREATE POLICY "Anyone can view active coupons" ON public.coupons
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Cafe staff can manage coupons" ON public.coupons;
CREATE POLICY "Cafe staff can manage coupons" ON public.coupons
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs 
      WHERE cs.user_id = auth.uid() 
      AND cs.is_active = true
    )
  );

-- RLS Policies for order_coupons
DROP POLICY IF EXISTS "Users can view their own order coupons" ON public.order_coupons;
CREATE POLICY "Users can view their own order coupons" ON public.order_coupons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_coupons.order_id
      AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Cafe staff can view order coupons" ON public.order_coupons;
CREATE POLICY "Cafe staff can view order coupons" ON public.order_coupons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = order_coupons.order_id
      AND cs.user_id = auth.uid()
      AND cs.is_active = true
    )
  );

DROP POLICY IF EXISTS "System can insert order coupons" ON public.order_coupons;
CREATE POLICY "System can insert order coupons" ON public.order_coupons
  FOR INSERT WITH CHECK (true); -- Allow inserts (will be validated by application logic)

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_coupons_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_coupons_updated_at ON public.coupons;
CREATE TRIGGER update_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_coupons_updated_at();

-- Function to increment coupon usage (for atomic updates)
CREATE OR REPLACE FUNCTION increment_coupon_usage(p_coupon_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.coupons
  SET used_count = used_count + 1,
      updated_at = NOW()
  WHERE id = p_coupon_id
    AND (usage_limit IS NULL OR used_count < usage_limit);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT ON public.coupons TO authenticated;
GRANT SELECT ON public.coupons TO anon;
GRANT SELECT ON public.order_coupons TO authenticated;
GRANT INSERT ON public.order_coupons TO authenticated;

SELECT '✅ Coupons table and related structures created successfully!' as status;

