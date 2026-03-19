-- =====================================================
-- UPDATE DELIVERY SYSTEM FOR GHS RULES
-- =====================================================
-- This updates the delivery system to:
-- 1. Only assign riders for off-campus cafes
-- 2. GHS cafes don't need delivery riders (delivered by cafe staff)
-- =====================================================

-- Update trigger function to only assign for off-campus cafes
CREATE OR REPLACE FUNCTION trigger_auto_assign_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_cafe_location_scope TEXT;
BEGIN
  -- Auto-assign when order is confirmed
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    -- Only assign if not already assigned
    IF NEW.delivery_rider_id IS NULL THEN
      -- Check if cafe is off-campus (only off-campus cafes need delivery riders)
      -- GHS cafes don't need delivery riders (delivered to GHS Hostel by cafe staff)
      SELECT location_scope INTO v_cafe_location_scope
      FROM public.cafes
      WHERE id = NEW.cafe_id;
      
      -- Only assign delivery rider for off-campus cafes
      IF v_cafe_location_scope = 'off_campus' THEN
        PERFORM auto_assign_delivery_rider(NEW.id);
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Update get_delivery_location_coords function
CREATE OR REPLACE FUNCTION get_delivery_location_coords(
  p_order_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_cafe RECORD;
  v_delivery_lat NUMERIC;
  v_delivery_lng NUMERIC;
  v_location_type TEXT;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get cafe details to check location scope
  SELECT * INTO v_cafe FROM cafes WHERE id = v_order.cafe_id;
  
  -- GHS Main Gate coordinates (MUJ Main Gate)
  -- lat: 26.8445, lng: 75.5670
  
  -- Determine delivery location
  IF v_cafe.location_scope = 'ghs' THEN
    -- GHS cafe: always deliver to GHS Main Gate (no delivery rider needed)
    v_delivery_lat := 26.8445;
    v_delivery_lng := 75.5670;
    v_location_type := 'ghs_main_gate';
  ELSIF v_order.delivery_block = 'OFF_CAMPUS' THEN
    -- Off-campus cafe order: use customer address coordinates
    v_delivery_lat := v_order.delivery_latitude;
    v_delivery_lng := v_order.delivery_longitude;
    v_location_type := 'off_campus';
  ELSE
    -- GHS user ordering from off-campus cafe: deliver to GHS Main Gate
    v_delivery_lat := 26.8445;
    v_delivery_lng := 75.5670;
    v_location_type := 'ghs_main_gate';
  END IF;
  
  RETURN json_build_object(
    'latitude', v_delivery_lat,
    'longitude', v_delivery_lng,
    'location_type', v_location_type
  );
END;
$$;

-- Show which cafes need coordinates
SELECT 
  'Cafes Needing Coordinates' as info,
  name,
  location_scope,
  CASE 
    WHEN location_scope = 'off_campus' AND (latitude IS NULL OR longitude IS NULL) 
      THEN '❌ Needs coordinates (off-campus cafe)'
    WHEN location_scope = 'off_campus' AND latitude IS NOT NULL 
      THEN '✅ Has coordinates'
    WHEN location_scope = 'ghs' 
      THEN '⏭️  Skip (GHS cafe - no rider needed)'
    ELSE '❓ Unknown'
  END as status
FROM public.cafes
WHERE is_active = true
ORDER BY 
  CASE WHEN location_scope = 'off_campus' AND (latitude IS NULL OR longitude IS NULL) THEN 1 ELSE 2 END,
  name;

SELECT '✅ Delivery system updated for GHS rules!' as status;
SELECT '📋 Only off-campus cafes need coordinates' as note;


