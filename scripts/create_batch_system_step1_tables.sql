-- =====================================================
-- STEP 1: CREATE TABLES ONLY
-- =====================================================
-- Run this first to create all tables
-- =====================================================

-- 1. Create delivery_batches table
CREATE TABLE IF NOT EXISTS public.delivery_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number TEXT UNIQUE NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  rider_id UUID REFERENCES public.delivery_riders(id),
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  total_orders INTEGER DEFAULT 0,
  total_earnings NUMERIC(10,2) DEFAULT 0,
  estimated_duration_minutes INTEGER,
  pickup_route JSONB,
  delivery_route JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add constraint separately
ALTER TABLE public.delivery_batches
DROP CONSTRAINT IF EXISTS valid_batch_status;

ALTER TABLE public.delivery_batches
ADD CONSTRAINT valid_batch_status 
CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'));

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_delivery_batches_status ON public.delivery_batches(status);
CREATE INDEX IF NOT EXISTS idx_delivery_batches_rider_id ON public.delivery_batches(rider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_batches_window ON public.delivery_batches(window_start, window_end);

-- 2. Add batch_id to delivery_assignments
ALTER TABLE public.delivery_assignments
ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.delivery_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_batch_id ON public.delivery_assignments(batch_id);

-- 3. Create cafe_rider_mappings table
CREATE TABLE IF NOT EXISTS public.cafe_rider_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cafe_id, rider_id)
);

CREATE INDEX IF NOT EXISTS idx_cafe_rider_mappings_cafe ON public.cafe_rider_mappings(cafe_id);
CREATE INDEX IF NOT EXISTS idx_cafe_rider_mappings_rider ON public.cafe_rider_mappings(rider_id);

-- 4. Create delivery_batch_config table
CREATE TABLE IF NOT EXISTS public.delivery_batch_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default configuration
INSERT INTO public.delivery_batch_config (key, value, description) VALUES
  ('batch_window_minutes', '30', 'Duration of each batch window in minutes'),
  ('min_orders_per_batch', '1', 'Minimum orders required to create a batch'),
  ('max_orders_per_batch', '15', 'Maximum orders per batch'),
  ('batch_creation_buffer_minutes', '2', 'Minutes before window end to start creating batch'),
  ('enable_hardcoded_mappings', 'true', 'Enable cafe-rider hardcoded mappings')
ON CONFLICT (key) DO NOTHING;

SELECT '✅ Step 1 Complete: All tables created' as status;


