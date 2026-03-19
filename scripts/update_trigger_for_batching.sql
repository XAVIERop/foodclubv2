-- =====================================================
-- UPDATE TRIGGER TO DISABLE REAL-TIME ASSIGNMENT
-- =====================================================
-- With batching system, we don't want real-time assignment
-- Orders will be assigned when batches are created
-- =====================================================

-- Disable the auto-assignment trigger
-- We'll use batch creation instead
DROP TRIGGER IF EXISTS auto_assign_delivery_trigger ON public.orders;

-- Optionally, we can keep the trigger but make it do nothing
-- Or create a new trigger that just marks orders as "ready for batching"
-- For now, let's disable it completely since batching will handle assignment

-- Create a comment explaining the change
COMMENT ON FUNCTION trigger_auto_assign_delivery() IS 
  'DISABLED: Real-time assignment replaced by batch delivery system. Use auto_create_batches() instead.';

-- =====================================================
-- VERIFY
-- =====================================================

SELECT 
  '✅ Trigger Disabled' as status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.triggers
      WHERE trigger_name = 'auto_assign_delivery_trigger'
    ) THEN 'Trigger still exists (should be dropped)'
    ELSE 'Trigger successfully disabled'
  END as trigger_status;


