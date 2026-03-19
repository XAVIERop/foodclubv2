-- =====================================================
-- FIX AUTO-ASSIGNMENT TRIGGER TO EXCLUDE DINE-IN ORDERS
-- =====================================================
-- The issue: Dine-in orders are being assigned to delivery riders
-- Solution: Only assign riders for delivery orders (not dine-in)
-- =====================================================

-- Update trigger function to exclude dine-in orders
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
      SELECT location_scope INTO v_cafe_location_scope
      FROM public.cafes
      WHERE id = NEW.cafe_id;
      
      -- Only assign delivery rider for:
      -- 1. Off-campus cafes
      -- 2. Delivery orders (NOT dine-in orders)
      IF v_cafe_location_scope = 'off_campus' 
         AND NEW.delivery_block IS NOT NULL 
         AND NEW.delivery_block::TEXT != 'DINE_IN' THEN
        PERFORM auto_assign_delivery_rider(NEW.id);
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Verify the trigger exists
SELECT 
  '✅ Trigger Updated' as status,
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'auto_assign_delivery_trigger'
  AND event_object_table = 'orders';

-- Check existing assignments that shouldn't exist (dine-in orders)
SELECT 
  '⚠️ Dine-In Orders with Assignments' as check_type,
  o.id,
  o.order_number,
  o.delivery_block::TEXT as delivery_block,
  c.name as cafe_name,
  c.location_scope,
  da.id as assignment_id,
  da.status
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.delivery_assignments da ON da.order_id = o.id
WHERE o.delivery_block::TEXT = 'DINE_IN'
ORDER BY o.created_at DESC;

