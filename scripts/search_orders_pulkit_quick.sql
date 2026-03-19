-- Quick Search: Orders by Pulkit Verma
-- Emails: pulkit.229302047@muj.manipal.edu, pulkitverma1203@gmail.com

-- Main query (most useful)
SELECT 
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
)
ORDER BY o.created_at DESC;









