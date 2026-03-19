-- =====================================================
-- STEP 2: CREATE FUNCTIONS
-- =====================================================
-- Run this after Step 1
-- =====================================================

-- Function: Get batch window for a timestamp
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
  SELECT value::INTEGER INTO v_window_minutes
  FROM public.delivery_batch_config
  WHERE key = 'batch_window_minutes';
  
  IF v_window_minutes IS NULL THEN
    v_window_minutes := 30;
  END IF;
  
  v_window_start := date_trunc('hour', p_timestamp) + 
    (EXTRACT(MINUTE FROM p_timestamp)::INTEGER / v_window_minutes) * (v_window_minutes || ' minutes')::INTERVAL;
  
  v_window_end := v_window_start + (v_window_minutes || ' minutes')::INTERVAL;
  
  v_window_number := TO_CHAR(v_window_start, 'YYYYMMDDHH24MI');
  
  RETURN QUERY SELECT v_window_start, v_window_end, v_window_number;
END;
$$;

-- Function: Find rider for batch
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
  SELECT value::BOOLEAN INTO v_enable_hardcoded
  FROM public.delivery_batch_config
  WHERE key = 'enable_hardcoded_mappings';
  
  IF v_enable_hardcoded IS NULL THEN
    v_enable_hardcoded := true;
  END IF;
  
  IF v_enable_hardcoded THEN
    FOR v_cafe_id IN SELECT unnest(p_cafe_ids) LOOP
      SELECT crm.rider_id INTO v_mapped_rider_id
      FROM public.cafe_rider_mappings crm
      WHERE crm.cafe_id = v_cafe_id
        AND crm.is_active = true
      ORDER BY crm.priority DESC
      LIMIT 1;
      
      IF v_mapped_rider_id IS NOT NULL THEN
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
  
  SELECT dr.id
  INTO v_rider_id
  FROM public.delivery_riders dr
  CROSS JOIN LATERAL (
    SELECT c.latitude, c.longitude
    FROM public.cafes c
    WHERE c.id = p_cafe_ids[1]
    LIMIT 1
  ) cafe_loc
  WHERE dr.status = 'available'
    AND dr.is_active = true
    AND dr.current_latitude IS NOT NULL
    AND dr.current_longitude IS NOT NULL
  ORDER BY (
    6371 * acos(
      cos(radians(cafe_loc.latitude)) * 
      cos(radians(dr.current_latitude)) * 
      cos(radians(dr.current_longitude) - radians(cafe_loc.longitude)) + 
      sin(radians(cafe_loc.latitude)) * 
      sin(radians(dr.current_latitude))
    )
  )
  LIMIT 1;
  
  RETURN v_rider_id;
END;
$$;

SELECT '✅ Step 2 Complete: Helper functions created' as status;


