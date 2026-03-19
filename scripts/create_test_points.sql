-- Create test points for a user at a specific cafe
-- Replace the user_id and cafe_id with actual values from your database

-- First, check your user_id and cafe_id
-- SELECT id, email FROM profiles LIMIT 5;
-- SELECT id, name FROM cafes LIMIT 5;

-- Example: Create 100 points for user at a cafe (expires in 7 days)
-- Replace 'USER_UUID_HERE' and 'CAFE_UUID_HERE' with actual UUIDs

INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  order_id,
  transaction_type,
  points,
  expiry_date,
  created_at
) VALUES (
  'USER_UUID_HERE'::UUID,  -- Replace with your user UUID
  'CAFE_UUID_HERE'::UUID,  -- Replace with a cafe UUID
  NULL,  -- No order_id for manual test points
  'earned',
  100,  -- 100 points = ₹100 value
  NOW() + INTERVAL '7 days',  -- Expires in 7 days
  NOW()
)
ON CONFLICT DO NOTHING;

-- Update the points summary
INSERT INTO cafe_loyalty_points (
  user_id,
  cafe_id,
  points,
  total_spent,
  loyalty_level,
  first_order_bonus_awarded,
  updated_at
)
VALUES (
  'USER_UUID_HERE'::UUID,
  'CAFE_UUID_HERE'::UUID,
  100,
  0,
  1,
  FALSE,
  NOW()
)
ON CONFLICT (user_id, cafe_id) 
DO UPDATE SET 
  points = cafe_loyalty_points.points + 100,
  updated_at = NOW();

-- Verify points were created
SELECT 
  clp.user_id,
  p.email,
  c.name as cafe_name,
  clp.points,
  COUNT(clt.id) as transaction_count
FROM cafe_loyalty_points clp
JOIN profiles p ON p.id = clp.user_id
JOIN cafes c ON c.id = clp.cafe_id
LEFT JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
WHERE clp.user_id = 'USER_UUID_HERE'::UUID
  AND clp.cafe_id = 'CAFE_UUID_HERE'::UUID
GROUP BY clp.user_id, p.email, c.name, clp.points;

-- Replace the user_id and cafe_id with actual values from your database

-- First, check your user_id and cafe_id
-- SELECT id, email FROM profiles LIMIT 5;
-- SELECT id, name FROM cafes LIMIT 5;

-- Example: Create 100 points for user at a cafe (expires in 7 days)
-- Replace 'USER_UUID_HERE' and 'CAFE_UUID_HERE' with actual UUIDs

INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  order_id,
  transaction_type,
  points,
  expiry_date,
  created_at
) VALUES (
  'USER_UUID_HERE'::UUID,  -- Replace with your user UUID
  'CAFE_UUID_HERE'::UUID,  -- Replace with a cafe UUID
  NULL,  -- No order_id for manual test points
  'earned',
  100,  -- 100 points = ₹100 value
  NOW() + INTERVAL '7 days',  -- Expires in 7 days
  NOW()
)
ON CONFLICT DO NOTHING;

-- Update the points summary
INSERT INTO cafe_loyalty_points (
  user_id,
  cafe_id,
  points,
  total_spent,
  loyalty_level,
  first_order_bonus_awarded,
  updated_at
)
VALUES (
  'USER_UUID_HERE'::UUID,
  'CAFE_UUID_HERE'::UUID,
  100,
  0,
  1,
  FALSE,
  NOW()
)
ON CONFLICT (user_id, cafe_id) 
DO UPDATE SET 
  points = cafe_loyalty_points.points + 100,
  updated_at = NOW();

-- Verify points were created
SELECT 
  clp.user_id,
  p.email,
  c.name as cafe_name,
  clp.points,
  COUNT(clt.id) as transaction_count
FROM cafe_loyalty_points clp
JOIN profiles p ON p.id = clp.user_id
JOIN cafes c ON c.id = clp.cafe_id
LEFT JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
WHERE clp.user_id = 'USER_UUID_HERE'::UUID
  AND clp.cafe_id = 'CAFE_UUID_HERE'::UUID
GROUP BY clp.user_id, p.email, c.name, clp.points;








