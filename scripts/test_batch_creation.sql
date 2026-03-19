-- =====================================================
-- TEST BATCH CREATION
-- =====================================================
-- Run this to test if batch creation works
-- =====================================================

-- 1. Check current configuration
SELECT 
  'Configuration' as check_type,
  key,
  value,
  description
FROM public.delivery_batch_config
ORDER BY key;

-- 2. Get current batch window
SELECT 
  'Current Window' as info,
  window_start,
  window_end,
  window_number
FROM get_batch_window(NOW());

-- 3. Check for ready orders (confirmed, off-campus, not dine-in, not assigned)
SELECT 
  'Ready Orders' as check_type,
  COUNT(*) as ready_orders_count,
  COUNT(DISTINCT o.cafe_id) as unique_cafes
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.status = 'confirmed'
  AND c.location_scope = 'off_campus'
  AND o.delivery_block::TEXT != 'DINE_IN'
  AND o.delivery_rider_id IS NULL
  AND o.created_at >= (SELECT window_start FROM get_batch_window(NOW()))
  AND o.created_at < (SELECT window_end FROM get_batch_window(NOW()))
  AND NOT EXISTS (
    SELECT 1 FROM public.delivery_assignments da
    WHERE da.order_id = o.id
  );

-- 4. Try to create a batch manually
DO $$
DECLARE
  v_batch_id UUID;
  v_window_record RECORD;
BEGIN
  SELECT * INTO v_window_record FROM get_batch_window(NOW());
  
  RAISE NOTICE 'Creating batch for window: % to %', v_window_record.window_start, v_window_record.window_end;
  
  v_batch_id := create_delivery_batch(v_window_record.window_start, v_window_record.window_end);
  
  IF v_batch_id IS NOT NULL THEN
    RAISE NOTICE '✅ Batch created successfully: %', v_batch_id;
  ELSE
    RAISE NOTICE '⚠️ No batch created (no ready orders in this window)';
  END IF;
END $$;

-- 5. View created batches
SELECT 
  'Created Batches' as info,
  batch_number,
  window_start,
  window_end,
  status,
  total_orders,
  total_earnings,
  dr.full_name as rider_name,
  created_at
FROM public.delivery_batches db
LEFT JOIN public.delivery_riders dr ON db.rider_id = dr.id
ORDER BY created_at DESC
LIMIT 5;

-- 6. View assignments in batches
SELECT 
  'Batch Assignments' as info,
  db.batch_number,
  o.order_number,
  c.name as cafe_name,
  da.status as assignment_status,
  dr.full_name as rider_name
FROM public.delivery_assignments da
JOIN public.delivery_batches db ON da.batch_id = db.id
JOIN public.orders o ON da.order_id = o.id
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
ORDER BY db.created_at DESC, o.order_number
LIMIT 10;


