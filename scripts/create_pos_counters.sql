-- POS Counters table for multi-counter support
CREATE TABLE IF NOT EXISTS public.pos_counters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cafe_id, name)
);

CREATE INDEX IF NOT EXISTS idx_pos_counters_cafe ON public.pos_counters(cafe_id);

ALTER TABLE public.pos_counters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cafe owners can manage counters"
  ON public.pos_counters FOR ALL
  USING (
    cafe_id IN (SELECT id FROM public.cafes WHERE owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin'))
  );

-- Add counter_id column to orders (nullable for backward compatibility)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'counter_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN counter_id UUID REFERENCES public.pos_counters(id) ON DELETE SET NULL;
  END IF;
END $$;
