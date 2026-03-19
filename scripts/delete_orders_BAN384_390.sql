-- Delete Orders: BAN000384 to BAN000390
-- 
-- ⚠️ WARNING: This permanently deletes orders and related data
-- Run the SELECT queries first to verify what will be deleted

-- Step 1: Preview what will be deleted
SELECT 
  id,
  order_number,
  status,
  total_amount,
  created_at
FROM orders
WHERE order_number BETWEEN 'BAN000384' AND 'BAN000390'
ORDER BY order_number;

-- Step 2: DELETE (Run after verifying Step 1)
-- Delete in correct order to handle foreign key constraints

-- Delete order items first
DELETE FROM order_items
WHERE order_id IN (
  SELECT id FROM orders
  WHERE order_number BETWEEN 'BAN000384' AND 'BAN000390'
);

-- Delete payment transactions (if any)
DELETE FROM payment_transactions
WHERE order_id IN (
  SELECT id FROM orders
  WHERE order_number BETWEEN 'BAN000384' AND 'BAN000390'
);

-- Delete the orders
DELETE FROM orders
WHERE order_number BETWEEN 'BAN000384' AND 'BAN000390';

-- Step 3: Verify deletion
SELECT COUNT(*) as remaining_orders
FROM orders
WHERE order_number BETWEEN 'BAN000384' AND 'BAN000390';
-- Should return 0









