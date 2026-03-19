-- =====================================================
-- REMOVE ASSIGNMENTS FOR DINE-IN ORDERS
-- =====================================================
-- This removes delivery assignments that were incorrectly created
-- for dine-in orders
-- =====================================================

-- Find and remove assignments for dine-in orders
DELETE FROM public.delivery_assignments
WHERE order_id IN (
  SELECT o.id
  FROM public.orders o
  WHERE o.delivery_block::TEXT = 'DINE_IN'
);

-- Also clear delivery_rider_id from dine-in orders
UPDATE public.orders
SET delivery_rider_id = NULL,
    delivery_assigned_at = NULL
WHERE delivery_block::TEXT = 'DINE_IN';

-- Show summary (should be 0 after deletion)
SELECT 
  '✅ Dine-In Assignments Removed' as status,
  COUNT(*) as remaining_dine_in_assignments
FROM public.delivery_assignments da
JOIN public.orders o ON da.order_id = o.id
WHERE o.delivery_block::TEXT = 'DINE_IN';

