-- =====================================================
-- TEST: Create batch table separately to isolate error
-- =====================================================

-- Check if table exists
SELECT 
  'Table Check' as info,
  EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'delivery_batches'
  ) as table_exists;

-- Try creating table with explicit column references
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
CHECK (public.delivery_batches.status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'));

SELECT '✅ Table created successfully' as status;


