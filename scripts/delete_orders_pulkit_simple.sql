-- Simple Delete: All Orders by Pulkit Verma
-- ⚠️ WARNING: Permanently deletes orders and related data

-- First, preview what will be deleted
SELECT 
  o.order_number,
  c.name as cafe_name,
  o.total_amount,
  o.created_at
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN cafes c ON o.cafe_id = c.id
WHERE (
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
)
ORDER BY o.created_at DESC;

-- Then delete (run after verifying above)
DELETE FROM order_items
WHERE order_id IN (
  SELECT o.id FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  )
);

DELETE FROM payment_transactions
WHERE order_id IN (
  SELECT o.id FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  )
);

DELETE FROM orders
WHERE id IN (
  SELECT o.id FROM orders o
  LEFT JOIN profiles p ON o.user_id = p.id
  WHERE (
    LOWER(p.email) IN (
      LOWER('pulkit.229302047@muj.manipal.edu'),
      LOWER('pulkitverma1203@gmail.com')
    )
    OR LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  )
);









