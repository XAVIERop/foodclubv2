-- =====================================================
-- MANUALLY TEST TRIGGER FUNCTION
-- =====================================================
-- This will help us see if the trigger function works when called directly
-- =====================================================

-- Get the latest confirmed order from Amor
DO $$
DECLARE
  v_order_id UUID;
  v_result JSON;
BEGIN
  -- Find latest confirmed order from Amor
  SELECT o.id INTO v_order_id
  FROM public.orders o
  JOIN public.cafes c ON o.cafe_id = c.id
  WHERE LOWER(c.name) LIKE '%amor%'
    AND o.status = 'confirmed'
    AND o.delivery_rider_id IS NULL  -- Not already assigned
  ORDER BY o.created_at DESC
  LIMIT 1;
  
  IF v_order_id IS NULL THEN
    RAISE NOTICE 'No unassigned confirmed order found from Amor';
  ELSE
    RAISE NOTICE 'Testing assignment for order: %', v_order_id;
    
    -- Try to assign manually
    SELECT auto_assign_delivery_rider(v_order_id) INTO v_result;
    
    RAISE NOTICE 'Assignment result: %', v_result;
  END IF;
END $$;

-- Show the result
SELECT 
  'Manual Assignment Test' as test_type,
  o.order_number,
  o.status,
  o.delivery_rider_id,
  da.id as assignment_id,
  da.status as assignment_status,
  dr.full_name as assigned_rider
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_assignments da ON da.order_id = o.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
WHERE LOWER(c.name) LIKE '%amor%'
  AND o.status = 'confirmed'
ORDER BY o.created_at DESC
LIMIT 1;

