-- =====================================================
-- DELETE TEST ORDERS CHA000159 to CHA000249
-- =====================================================
-- This removes test orders and all related data
-- =====================================================

-- First, check which orders will be deleted
SELECT 
  'Orders to be deleted' as check_type,
  o.id,
  o.order_number,
  o.status,
  o.total_amount,
  o.created_at,
  c.name as cafe_name
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.order_number LIKE 'CHA000%'
  AND o.order_number >= 'CHA000159'
  AND o.order_number <= 'CHA000249'
ORDER BY o.order_number;

-- Delete delivery assignments for these orders first (if any)
DELETE FROM public.delivery_assignments
WHERE order_id IN (
  SELECT o.id
  FROM public.orders o
  WHERE o.order_number LIKE 'CHA000%'
    AND o.order_number >= 'CHA000159'
    AND o.order_number <= 'CHA000249'
);

-- Delete order items for these orders
DELETE FROM public.order_items
WHERE order_id IN (
  SELECT o.id
  FROM public.orders o
  WHERE o.order_number LIKE 'CHA000%'
    AND o.order_number >= 'CHA000159'
    AND o.order_number <= 'CHA000249'
);

-- Delete order notifications for these orders (if any)
DELETE FROM public.order_notifications
WHERE order_id IN (
  SELECT o.id
  FROM public.orders o
  WHERE o.order_number LIKE 'CHA000%'
    AND o.order_number >= 'CHA000159'
    AND o.order_number <= 'CHA000249'
);

-- Finally, delete the orders themselves
DELETE FROM public.orders
WHERE order_number LIKE 'CHA000%'
  AND order_number >= 'CHA000159'
  AND order_number <= 'CHA000249';

-- Verify deletion
SELECT 
  '✅ Deletion Complete' as status,
  COUNT(*) as remaining_test_orders
FROM public.orders
WHERE order_number LIKE 'CHA000%'
  AND order_number >= 'CHA000159'
  AND order_number <= 'CHA000249';

-- Show summary
SELECT 
  'Summary' as info,
  'Test orders CHA000159 to CHA000249 have been deleted' as message;


