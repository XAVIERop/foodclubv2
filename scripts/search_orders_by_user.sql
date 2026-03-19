-- Search Orders by User Name or Email
-- Searches for orders from user: Pulkit Verma
-- Emails: pulkit.229302047@muj.manipal.edu, pulkitverma1203@gmail.com

-- Method 1: Search by email (most reliable)
SELECT 
  o.id,
  o.order_number,
  o.cafe_id,
  c.name as cafe_name,
  o.status,
  o.total_amount,
  o.payment_method,
  o.created_at,
  p.full_name,
  p.email,
  p.phone,
  p.block
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN cafes c ON o.cafe_id = c.id
WHERE LOWER(p.email) IN (
  LOWER('pulkit.229302047@muj.manipal.edu'),
  LOWER('pulkitverma1203@gmail.com')
)
ORDER BY o.created_at DESC;

-- Method 2: Search by name (case-insensitive, partial match)
SELECT 
  o.id,
  o.order_number,
  o.cafe_id,
  c.name as cafe_name,
  o.status,
  o.total_amount,
  o.payment_method,
  o.created_at,
  p.full_name,
  p.email,
  p.phone,
  p.block
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN cafes c ON o.cafe_id = c.id
WHERE LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
   OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
ORDER BY o.created_at DESC;

-- Method 3: Combined search (email OR name)
SELECT 
  o.id,
  o.order_number,
  o.cafe_id,
  c.name as cafe_name,
  o.status,
  o.total_amount,
  o.payment_method,
  o.created_at,
  o.delivery_block,
  o.delivery_address,
  p.full_name,
  p.email,
  p.phone,
  p.block,
  p.student_id
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN cafes c ON o.cafe_id = c.id
WHERE (
  -- Match by email
  LOWER(p.email) IN (
    LOWER('pulkit.229302047@muj.manipal.edu'),
    LOWER('pulkitverma1203@gmail.com')
  )
  OR
  -- Match by name (case-insensitive, handles variations)
  LOWER(p.full_name) LIKE LOWER('%pulkit%verma%')
  OR LOWER(p.full_name) LIKE LOWER('%pulkit verma%')
  OR LOWER(p.full_name) = LOWER('pulkit verma')
)
ORDER BY o.created_at DESC;

-- Method 4: Detailed view with order items
SELECT 
  o.id as order_id,
  o.order_number,
  c.name as cafe_name,
  o.status,
  o.total_amount,
  o.payment_method,
  o.created_at,
  o.delivery_block,
  o.delivery_address,
  p.full_name,
  p.email,
  p.phone,
  p.block as user_block,
  p.student_id,
  -- Order items summary
  (
    SELECT COUNT(*) 
    FROM order_items oi 
    WHERE oi.order_id = o.id
  ) as item_count,
  (
    SELECT STRING_AGG(mi.name || ' x' || oi.quantity, ', ')
    FROM order_items oi
    JOIN menu_items mi ON oi.menu_item_id = mi.id
    WHERE oi.order_id = o.id
    LIMIT 5
  ) as items_preview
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

-- Method 5: Summary statistics
SELECT 
  COUNT(*) as total_orders,
  SUM(o.total_amount) as total_spent,
  MIN(o.created_at) as first_order_date,
  MAX(o.created_at) as last_order_date,
  COUNT(DISTINCT o.cafe_id) as cafes_ordered_from,
  STRING_AGG(DISTINCT c.name, ', ') as cafe_names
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
);









