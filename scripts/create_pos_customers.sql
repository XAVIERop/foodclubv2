-- POS Customers table for storing customer data across cafes
CREATE TABLE IF NOT EXISTS public.pos_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  name TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  total_orders INTEGER DEFAULT 0,
  total_spent DECIMAL(10,2) DEFAULT 0,
  last_order_at TIMESTAMPTZ,
  notes TEXT,
  is_vip BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cafe_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_pos_customers_cafe ON public.pos_customers(cafe_id);
CREATE INDEX IF NOT EXISTS idx_pos_customers_phone ON public.pos_customers(phone);

ALTER TABLE public.pos_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cafe owners can manage their customers"
  ON public.pos_customers FOR ALL
  USING (
    cafe_id IN (SELECT id FROM public.cafes WHERE owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin'))
  );
