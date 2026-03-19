-- =====================================================
-- CREATE BATCH DELIVERY SYSTEM
-- =====================================================
-- This implements a 30-minute batching system where orders
-- are grouped into batches and assigned to riders
-- =====================================================

-- =====================================================
-- 1. CREATE BATCH TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.delivery_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number TEXT UNIQUE NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  rider_id UUID REFERENCES public.delivery_riders(id),
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'
  assigned_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  total_orders INTEGER DEFAULT 0,
  total_earnings NUMERIC(10,2) DEFAULT 0,
  estimated_duration_minutes INTEGER,
  pickup_route JSONB, -- Optimized pickup sequence
  delivery_route JSONB, -- Optimized delivery sequence
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_batch_status CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'))
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_delivery_batches_status ON public.delivery_batches(status);
CREATE INDEX IF NOT EXISTS idx_delivery_batches_rider_id ON public.delivery_batches(rider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_batches_window ON public.delivery_batches(window_start, window_end);

-- =====================================================
-- 2. ADD BATCH_ID TO DELIVERY_ASSIGNMENTS
-- =====================================================

ALTER TABLE public.delivery_assignments
ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.delivery_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_batch_id ON public.delivery_assignments(batch_id);

-- =====================================================
-- 3. CREATE CAFE-RIDER MAPPING TABLE (for hardcoded assignments)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.cafe_rider_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0, -- Higher priority = preferred rider
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cafe_id, rider_id)
);

CREATE INDEX IF NOT EXISTS idx_cafe_rider_mappings_cafe ON public.cafe_rider_mappings(cafe_id);
CREATE INDEX IF NOT EXISTS idx_cafe_rider_mappings_rider ON public.cafe_rider_mappings(rider_id);

-- =====================================================
-- 4. CREATE BATCH CONFIGURATION TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.delivery_batch_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default configuration
INSERT INTO public.delivery_batch_config (key, value, description) VALUES
  ('batch_window_minutes', '30', 'Duration of each batch window in minutes'),
  ('min_orders_per_batch', '1', 'Minimum orders required to create a batch (1 = create even with single order)'),
  ('max_orders_per_batch', '15', 'Maximum orders per batch'),
  ('batch_creation_buffer_minutes', '2', 'Minutes before window end to start creating batch'),
  ('enable_hardcoded_mappings', 'true', 'Enable cafe-rider hardcoded mappings')
ON CONFLICT (key) DO NOTHING;

-- =====================================================
-- 5. FUNCTION: Get batch window for a timestamp
-- =====================================================

CREATE OR REPLACE FUNCTION get_batch_window(p_timestamp TIMESTAMPTZ)
RETURNS TABLE (
  window_start TIMESTAMPTZ,
  window_end TIMESTAMPTZ,
  window_number TEXT
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_window_minutes INTEGER;
  v_window_start TIMESTAMPTZ;
  v_window_end TIMESTAMPTZ;
  v_window_number TEXT;
BEGIN
  -- Get window duration from config
  SELECT value::INTEGER INTO v_window_minutes
  FROM public.delivery_batch_config
  WHERE key = 'batch_window_minutes';
  
  -- Default to 30 if not set
  IF v_window_minutes IS NULL THEN
    v_window_minutes := 30;
  END IF;
  
  -- Calculate window start (round down to nearest window)
  v_window_start := date_trunc('hour', p_timestamp) + 
    (EXTRACT(MINUTE FROM p_timestamp)::INTEGER / v_window_minutes) * (v_window_minutes || ' minutes')::INTERVAL;
  
  -- Calculate window end
  v_window_end := v_window_start + (v_window_minutes || ' minutes')::INTERVAL;
  
  -- Generate window number (format: YYYYMMDDHHMM)
  v_window_number := TO_CHAR(v_window_start, 'YYYYMMDDHH24MI');
  
  RETURN QUERY SELECT v_window_start, v_window_end, v_window_number;
END;
$$;

-- =====================================================
-- 6. FUNCTION: Find rider for batch (nearest or hardcoded)
-- =====================================================

CREATE OR REPLACE FUNCTION find_rider_for_batch(
  p_batch_id UUID,
  p_cafe_ids UUID[]
)
RETURNS UUID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_rider_id UUID;
  v_enable_hardcoded BOOLEAN;
  v_cafe_id UUID;
  v_mapped_rider_id UUID;
BEGIN
  -- Check if hardcoded mappings are enabled
  SELECT value::BOOLEAN INTO v_enable_hardcoded
  FROM public.delivery_batch_config
  WHERE key = 'enable_hardcoded_mappings';
  
  IF v_enable_hardcoded IS NULL THEN
    v_enable_hardcoded := true;
  END IF;
  
  -- First, check for hardcoded cafe-rider mappings
  IF v_enable_hardcoded THEN
    -- Check if any cafe in the batch has a hardcoded rider
    FOR v_cafe_id IN SELECT unnest(p_cafe_ids) LOOP
      SELECT rider_id INTO v_mapped_rider_id
      FROM public.cafe_rider_mappings
      WHERE cafe_id = v_cafe_id
        AND is_active = true
      ORDER BY priority DESC
      LIMIT 1;
      
      IF v_mapped_rider_id IS NOT NULL THEN
        -- Check if rider is available
        IF EXISTS (
          SELECT 1 FROM public.delivery_riders dr_check
          WHERE dr_check.id = v_mapped_rider_id
            AND dr_check.status = 'available'
            AND dr_check.is_active = true
        ) THEN
          RETURN v_mapped_rider_id;
        END IF;
      END IF;
    END LOOP;
  END IF;
  
  -- If no hardcoded mapping or rider not available, find nearest available rider
  -- Get first cafe location for distance calculation
  SELECT 
    dr.id
  INTO v_rider_id
  FROM public.delivery_riders dr
  CROSS JOIN LATERAL (
    SELECT latitude, longitude
    FROM public.cafes
    WHERE id = p_cafe_ids[1]
    LIMIT 1
  ) c
  WHERE dr.status = 'available'
    AND dr.is_active = true
    AND dr.current_latitude IS NOT NULL
    AND dr.current_longitude IS NOT NULL
  ORDER BY (
    -- Calculate distance using Haversine formula
    6371 * acos(
      cos(radians(c.latitude)) * 
      cos(radians(dr.current_latitude)) * 
      cos(radians(dr.current_longitude) - radians(c.longitude)) + 
      sin(radians(c.latitude)) * 
      sin(radians(dr.current_latitude))
    )
  )
  LIMIT 1;
  
  RETURN v_rider_id;
END;
$$;

-- =====================================================
-- 7. FUNCTION: Create batch from ready orders
-- =====================================================

CREATE OR REPLACE FUNCTION create_delivery_batch(
  p_window_start TIMESTAMPTZ,
  p_window_end TIMESTAMPTZ
)
RETURNS UUID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_batch_id UUID;
  v_batch_number TEXT;
  v_window_number TEXT;
  v_order_count INTEGER;
  v_total_earnings NUMERIC(10,2);
  v_rider_id UUID;
  v_cafe_ids UUID[];
BEGIN
  -- Generate batch number
  v_window_number := TO_CHAR(p_window_start, 'YYYYMMDDHH24MI');
  v_batch_number := 'BATCH-' || v_window_number;
  
  -- Check if batch already exists
  SELECT id INTO v_batch_id
  FROM public.delivery_batches
  WHERE batch_number = v_batch_number;
  
  IF v_batch_id IS NOT NULL THEN
    RETURN v_batch_id;
  END IF;
  
  -- Get all ready orders in this window
  -- Ready = confirmed status and from off-campus cafes
  WITH ready_orders AS (
    SELECT 
      o.id,
      o.cafe_id,
      o.total_amount,
      o.delivery_block,
      c.location_scope
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'confirmed'
      AND c.location_scope = 'off_campus'
      AND o.delivery_block::TEXT != 'DINE_IN'
      AND o.delivery_rider_id IS NULL
      AND o.created_at >= p_window_start
      AND o.created_at < p_window_end
      AND NOT EXISTS (
        SELECT 1 FROM public.delivery_assignments da
        WHERE da.order_id = o.id
      )
  )
  SELECT 
    COUNT(*),
    COALESCE(SUM(total_amount * 0.1), 0) -- Rough earnings estimate (10% of order value)
  INTO v_order_count, v_total_earnings
  FROM ready_orders;
  
  -- Only create batch if there are orders
  IF v_order_count = 0 THEN
    RETURN NULL;
  END IF;
  
  -- Get unique cafe IDs for rider assignment
  SELECT ARRAY_AGG(DISTINCT cafe_id) INTO v_cafe_ids
  FROM (
    SELECT o.cafe_id
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'confirmed'
      AND c.location_scope = 'off_campus'
      AND o.delivery_block::TEXT != 'DINE_IN'
      AND o.delivery_rider_id IS NULL
      AND o.created_at >= p_window_start
      AND o.created_at < p_window_end
      AND NOT EXISTS (
        SELECT 1 FROM public.delivery_assignments da
        WHERE da.order_id = o.id
      )
  ) cafes;
  
  -- Find rider for this batch
  v_rider_id := find_rider_for_batch(NULL, v_cafe_ids);
  
  -- Create batch
  INSERT INTO public.delivery_batches (
    batch_number,
    window_start,
    window_end,
    rider_id,
    status,
    total_orders,
    total_earnings,
    assigned_at
  ) VALUES (
    v_batch_number,
    p_window_start,
    p_window_end,
    v_rider_id,
    (CASE WHEN v_rider_id IS NOT NULL THEN 'assigned'::TEXT ELSE 'pending'::TEXT END),
    v_order_count,
    v_total_earnings,
    (CASE WHEN v_rider_id IS NOT NULL THEN NOW() ELSE NULL END)
  )
  RETURNING id INTO v_batch_id;
  
  -- Create assignments for all orders in batch
  INSERT INTO public.delivery_assignments (
    order_id,
    rider_id,
    batch_id,
    status,
    assigned_at
  )
  SELECT 
    o.id,
    v_rider_id,
    v_batch_id,
    'assigned'::TEXT,
    NOW()
  FROM public.orders o
  JOIN public.cafes c ON o.cafe_id = c.id
  WHERE o.status = 'confirmed'
    AND c.location_scope = 'off_campus'
    AND o.delivery_block::TEXT != 'DINE_IN'
    AND o.delivery_rider_id IS NULL
    AND o.created_at >= p_window_start
    AND o.created_at < p_window_end
    AND NOT EXISTS (
      SELECT 1 FROM public.delivery_assignments da
      WHERE da.order_id = o.id
    );
  
  -- Update orders with rider_id
  UPDATE public.orders
  SET delivery_rider_id = v_rider_id,
      delivery_assigned_at = NOW()
  WHERE id IN (
    SELECT order_id FROM public.delivery_assignments
    WHERE batch_id = v_batch_id
  );
  
  -- Update rider status if assigned
  IF v_rider_id IS NOT NULL THEN
    UPDATE public.delivery_riders
    SET status = 'busy'
    WHERE id = v_rider_id;
  END IF;
  
  RETURN v_batch_id;
END;
$$;

-- =====================================================
-- 8. FUNCTION: Auto-create batches (to be called periodically)
-- =====================================================

CREATE OR REPLACE FUNCTION auto_create_batches()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_batch_window_minutes INTEGER;
  v_buffer_minutes INTEGER;
  v_current_time TIMESTAMPTZ;
  v_window_start TIMESTAMPTZ;
  v_window_end TIMESTAMPTZ;
  v_batches_created INTEGER := 0;
  v_window_record RECORD;
BEGIN
  -- Get configuration
  SELECT value::INTEGER INTO v_batch_window_minutes
  FROM public.delivery_batch_config
  WHERE key = 'batch_window_minutes';
  
  SELECT value::INTEGER INTO v_buffer_minutes
  FROM public.delivery_batch_config
  WHERE key = 'batch_creation_buffer_minutes';
  
  IF v_batch_window_minutes IS NULL THEN
    v_batch_window_minutes := 30;
  END IF;
  
  IF v_buffer_minutes IS NULL THEN
    v_buffer_minutes := 2;
  END IF;
  
  v_current_time := NOW();
  
  -- Create batches for windows that are ending soon
  -- Check current window and previous window (in case we missed it)
  FOR v_window_record IN 
    SELECT * FROM get_batch_window(v_current_time)
    UNION
    SELECT * FROM get_batch_window(v_current_time - (v_batch_window_minutes || ' minutes')::INTERVAL)
  LOOP
      -- Only create batch if we're within buffer time of window end
      IF v_current_time >= (v_window_record.window_end - (v_buffer_minutes || ' minutes')::INTERVAL) THEN
        -- Check if batch doesn't already exist
        IF NOT EXISTS (
          SELECT 1 FROM public.delivery_batches
          WHERE window_start = v_window_record.window_start
            AND window_end = v_window_record.window_end
        ) THEN
        -- Create batch
        IF create_delivery_batch(v_window_record.window_start, v_window_record.window_end) IS NOT NULL THEN
          v_batches_created := v_batches_created + 1;
        END IF;
      END IF;
    END IF;
  END LOOP;
  
  RETURN v_batches_created;
END;
$$;

-- =====================================================
-- 9. GRANT PERMISSIONS
-- =====================================================

GRANT SELECT, INSERT, UPDATE ON public.delivery_batches TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cafe_rider_mappings TO authenticated;
GRANT SELECT ON public.delivery_batch_config TO authenticated;
GRANT EXECUTE ON FUNCTION get_batch_window TO authenticated;
GRANT EXECUTE ON FUNCTION find_rider_for_batch TO authenticated;
GRANT EXECUTE ON FUNCTION create_delivery_batch TO authenticated;
GRANT EXECUTE ON FUNCTION auto_create_batches TO authenticated;

-- =====================================================
-- 10. VERIFY CREATION
-- =====================================================

SELECT 
  '✅ Batch Delivery System Created' as status,
  (SELECT COUNT(*) FROM public.delivery_batches) as existing_batches,
  (SELECT COUNT(*) FROM public.cafe_rider_mappings) as cafe_rider_mappings;

