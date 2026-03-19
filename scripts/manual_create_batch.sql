-- =====================================================
-- MANUALLY CREATE BATCH FOR TESTING
-- =====================================================
-- Use this to manually trigger batch creation
-- Useful for testing or if auto-create didn't run
-- =====================================================

-- Option 1: Create batch for current window
DO $$
DECLARE
  v_batch_id UUID;
  v_window_record RECORD;
BEGIN
  -- Get current window
  SELECT * INTO v_window_record FROM get_batch_window(NOW());
  
  RAISE NOTICE 'Creating batch for window: % to %', v_window_record.window_start, v_window_record.window_end;
  
  -- Create batch
  v_batch_id := create_delivery_batch(v_window_record.window_start, v_window_record.window_end);
  
  IF v_batch_id IS NOT NULL THEN
    RAISE NOTICE '✅ Batch created: %', v_batch_id;
  ELSE
    RAISE NOTICE '⚠️ No orders ready for batching in this window';
  END IF;
END $$;

-- Option 2: Create batch for specific time window
-- Uncomment and modify as needed:
/*
SELECT create_delivery_batch(
  '2024-01-15 11:00:00+00'::TIMESTAMPTZ,  -- window_start
  '2024-01-15 11:30:00+00'::TIMESTAMPTZ   -- window_end
);
*/

-- Option 3: Run auto-create (checks all eligible windows)
SELECT 
  'Batches Created' as status,
  auto_create_batches() as batches_created;

-- View recent batches
SELECT 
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
LIMIT 10;


