-- Delete All Orders by Pulkit Verma
-- Emails: pulkit.229302047@muj.manipal.edu, pulkitverma1203@gmail.com
-- 
-- ⚠️ WARNING: This will permanently delete ALL orders and related data
-- Run the SELECT queries first to verify what will be deleted

-- Step 1: Preview what will be deleted
SELECT 
  o.id,
  o.order_number,
  c.name as cafe_name,
  o.status,
  o.total_amount,
  o.created_at,
  p.full_name,
  p.email
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN cafes c ON o.cafe_id = c.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
)
ORDER BY o.created_at DESC;

-- Step 2: Count orders that will be deleted
SELECT 
  COUNT(*) as orders_to_delete,
  SUM(o.total_amount) as total_amount_to_delete
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
);

-- Step 3: Check order items that will be deleted
SELECT 
  COUNT(*) as order_items_to_delete
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
LEFT JOIN profiles p ON o.user_id = p.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
);

-- Step 4: Check payment transactions that will be deleted
SELECT 
  COUNT(*) as payment_transactions_to_delete
FROM payment_transactions pt
JOIN orders o ON pt.order_id = o.id
LEFT JOIN profiles p ON o.user_id = p.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
);

-- Step 5: DELETE (Run this only after verifying Steps 1-4)
-- Delete order items first (due to foreign key constraint)
DELETE FROM order_items
WHERE order_id IN (
  SELECT o.id
  FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
    OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
  )
);

-- Delete payment transactions (if any)
DELETE FROM payment_transactions
WHERE order_id IN (
  SELECT o.id
  FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
    OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
  )
);

-- Finally, delete the orders
DELETE FROM orders
WHERE id IN (
  SELECT o.id
  FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
    OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
  )
);

-- Step 6: Verify deletion
SELECT 
  COUNT(*) as remaining_orders
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
);
-- Should return 0









