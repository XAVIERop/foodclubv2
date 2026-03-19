-- =====================================================
-- STEP 4: GRANT PERMISSIONS
-- =====================================================
-- Run this after Step 3
-- =====================================================

GRANT SELECT, INSERT, UPDATE ON public.delivery_batches TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cafe_rider_mappings TO authenticated;
GRANT SELECT ON public.delivery_batch_config TO authenticated;
GRANT EXECUTE ON FUNCTION get_batch_window TO authenticated;
GRANT EXECUTE ON FUNCTION find_rider_for_batch TO authenticated;
GRANT EXECUTE ON FUNCTION create_delivery_batch TO authenticated;
GRANT EXECUTE ON FUNCTION auto_create_batches TO authenticated;

SELECT '✅ Step 4 Complete: Permissions granted' as status;


