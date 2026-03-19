-- Delete Orders by Order Number Range
-- Orders: BAN000384 to BAN000390
-- 
-- WARNING: This will permanently delete orders and their related data
-- Run the SELECT queries first to verify what will be deleted

-- Step 1: Check what orders will be deleted
SELECT 
  id,
  order_number,
  user_id,
  cafe_id,
  status,
  total_amount,
  created_at
FROM orders
WHERE order_number >= 'BAN000384'
  AND order_number <= 'BAN000390'
ORDER BY order_number;

-- Step 2: Check order items that will be deleted
SELECT 
  oi.id as order_item_id,
  o.order_number,
  oi.menu_item_id,
  oi.quantity,
  oi.total_price
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.order_number >= 'BAN000384'
  AND o.order_number <= 'BAN000390'
ORDER BY o.order_number;

-- Step 3: Check payment transactions that will be deleted (if any)
SELECT 
  pt.id as transaction_id,
  o.order_number,
  pt.amount,
  pt.status,
  pt.payment_method
FROM payment_transactions pt
JOIN orders o ON pt.order_id = o.id
WHERE o.order_number >= 'BAN000384'
  AND o.order_number <= 'BAN000390'
ORDER BY o.order_number;

-- Step 4: DELETE (Run this only after verifying the above)
-- Delete order items first (due to foreign key constraint)
DELETE FROM order_items
WHERE order_id IN (
  SELECT id FROM orders
  WHERE order_number >= 'BAN000384'
    AND order_number <= 'BAN000390'
);

-- Delete payment transactions (if any)
DELETE FROM payment_transactions
WHERE order_id IN (
  SELECT id FROM orders
  WHERE order_number >= 'BAN000384'
    AND order_number <= 'BAN000390'
);

-- Finally, delete the orders
DELETE FROM orders
WHERE order_number >= 'BAN000384'
  AND order_number <= 'BAN000390';

-- Step 5: Verify deletion
SELECT 
  COUNT(*) as remaining_orders_in_range
FROM orders
WHERE order_number >= 'BAN000384'
  AND order_number <= 'BAN000390';
-- Should return 0









