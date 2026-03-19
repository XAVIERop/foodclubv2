-- =====================================================
-- STEP 3: CREATE MAIN BATCH CREATION FUNCTION
-- =====================================================
-- Run this after Step 2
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
  v_batch_status TEXT;
BEGIN
  v_window_number := TO_CHAR(p_window_start, 'YYYYMMDDHH24MI');
  v_batch_number := 'BATCH-' || v_window_number;
  
  SELECT id INTO v_batch_id
  FROM public.delivery_batches
  WHERE batch_number = v_batch_number;
  
  IF v_batch_id IS NOT NULL THEN
    RETURN v_batch_id;
  END IF;
  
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
      AND o.delivery_block::TEXT != 'TAKEAWAY'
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
    COALESCE(SUM(total_amount * 0.1), 0)
  INTO v_order_count, v_total_earnings
  FROM ready_orders;
  
  IF v_order_count = 0 THEN
    RETURN NULL;
  END IF;
  
  SELECT ARRAY_AGG(DISTINCT cafe_id) INTO v_cafe_ids
  FROM (
    SELECT o.cafe_id
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'confirmed'
      AND c.location_scope = 'off_campus'
      AND o.delivery_block::TEXT != 'DINE_IN'
      AND o.delivery_block::TEXT != 'TAKEAWAY'
      AND o.delivery_rider_id IS NULL
      AND o.created_at >= p_window_start
      AND o.created_at < p_window_end
      AND NOT EXISTS (
        SELECT 1 FROM public.delivery_assignments da
        WHERE da.order_id = o.id
      )
  ) cafes;
  
  v_rider_id := find_rider_for_batch(NULL, v_cafe_ids);
  
  IF v_rider_id IS NOT NULL THEN
    v_batch_status := 'assigned';
  ELSE
    v_batch_status := 'pending';
  END IF;
  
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
    v_batch_status,
    v_order_count,
    v_total_earnings,
    CASE WHEN v_rider_id IS NOT NULL THEN NOW() ELSE NULL END
  )
  RETURNING id INTO v_batch_id;
  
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
  
  UPDATE public.orders
  SET delivery_rider_id = v_rider_id,
      delivery_assigned_at = NOW()
  WHERE id IN (
    SELECT order_id FROM public.delivery_assignments
    WHERE batch_id = v_batch_id
  );
  
  IF v_rider_id IS NOT NULL THEN
    UPDATE public.delivery_riders
    SET status = 'busy'
    WHERE id = v_rider_id;
  END IF;
  
  RETURN v_batch_id;
END;
$$;

-- Function: Auto-create batches
CREATE OR REPLACE FUNCTION auto_create_batches()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_batch_window_minutes INTEGER;
  v_buffer_minutes INTEGER;
  v_current_time TIMESTAMPTZ;
  v_batches_created INTEGER := 0;
  v_window_record RECORD;
BEGIN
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
  
  FOR v_window_record IN 
    SELECT * FROM get_batch_window(v_current_time)
    UNION
    SELECT * FROM get_batch_window(v_current_time - (v_batch_window_minutes || ' minutes')::INTERVAL)
  LOOP
    IF v_current_time >= (v_window_record.window_end - (v_buffer_minutes || ' minutes')::INTERVAL) THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.delivery_batches
        WHERE window_start = v_window_record.window_start
          AND window_end = v_window_record.window_end
      ) THEN
        IF create_delivery_batch(v_window_record.window_start, v_window_record.window_end) IS NOT NULL THEN
          v_batches_created := v_batches_created + 1;
        END IF;
      END IF;
    END IF;
  END LOOP;
  
  RETURN v_batches_created;
END;
$$;

SELECT '✅ Step 3 Complete: Main batch functions created' as status;

