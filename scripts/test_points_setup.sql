-- Complete setup for testing loyalty points
-- Step 1: Open cafes for testing
-- Step 2: Create test points for your user

-- =====================================================
-- STEP 1: Open cafes for testing
-- =====================================================

UPDATE cafes
SET 
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    updated_at = NOW()
WHERE is_active = true;

-- =====================================================
-- STEP 2: Get your user ID and a cafe ID
-- =====================================================

-- Replace 'your-email@muj.manipal.edu' with your actual email
SELECT 
    'YOUR USER ID' as info_type,
    id as user_id,
    email,
    full_name
FROM profiles
WHERE email = 'your-email@muj.manipal.edu'
LIMIT 1;

-- Get a cafe ID (choose any cafe)
SELECT 
    'CAFE ID' as info_type,
    id as cafe_id,
    name as cafe_name,
    location_scope
FROM cafes
WHERE is_active = true
ORDER BY name
LIMIT 5;

-- =====================================================
-- STEP 3: Create test points (replace UUIDs below)
-- =====================================================

-- Uncomment and replace UUIDs after running Step 2:
/*
-- Create 100 test points (expires in 7 days)
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID_HERE'::UUID,  -- Replace with your user UUID from Step 2
  'YOUR_CAFE_UUID_HERE'::UUID,  -- Replace with a cafe UUID from Step 2
  'earned',
  100,  -- 100 points = ₹100 value
  NOW() + INTERVAL '7 days'
);

-- Update points summary
INSERT INTO cafe_loyalty_points (user_id, cafe_id, points, total_spent, loyalty_level)
VALUES (
  'YOUR_USER_UUID_HERE'::UUID,
  'YOUR_CAFE_UUID_HERE'::UUID,
  100,
  0,
  1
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
WHERE clp.user_id = 'YOUR_USER_UUID_HERE'::UUID
GROUP BY clp.user_id, p.email, c.name, clp.points;
*/

-- Step 1: Open cafes for testing
-- Step 2: Create test points for your user

-- =====================================================
-- STEP 1: Open cafes for testing
-- =====================================================

UPDATE cafes
SET 
    accepting_orders = true,
    accept_delivery_orders = true,
    accept_table_orders = true,
    updated_at = NOW()
WHERE is_active = true;

-- =====================================================
-- STEP 2: Get your user ID and a cafe ID
-- =====================================================

-- Replace 'your-email@muj.manipal.edu' with your actual email
SELECT 
    'YOUR USER ID' as info_type,
    id as user_id,
    email,
    full_name
FROM profiles
WHERE email = 'your-email@muj.manipal.edu'
LIMIT 1;

-- Get a cafe ID (choose any cafe)
SELECT 
    'CAFE ID' as info_type,
    id as cafe_id,
    name as cafe_name,
    location_scope
FROM cafes
WHERE is_active = true
ORDER BY name
LIMIT 5;

-- =====================================================
-- STEP 3: Create test points (replace UUIDs below)
-- =====================================================

-- Uncomment and replace UUIDs after running Step 2:
/*
-- Create 100 test points (expires in 7 days)
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID_HERE'::UUID,  -- Replace with your user UUID from Step 2
  'YOUR_CAFE_UUID_HERE'::UUID,  -- Replace with a cafe UUID from Step 2
  'earned',
  100,  -- 100 points = ₹100 value
  NOW() + INTERVAL '7 days'
);

-- Update points summary
INSERT INTO cafe_loyalty_points (user_id, cafe_id, points, total_spent, loyalty_level)
VALUES (
  'YOUR_USER_UUID_HERE'::UUID,
  'YOUR_CAFE_UUID_HERE'::UUID,
  100,
  0,
  1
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
WHERE clp.user_id = 'YOUR_USER_UUID_HERE'::UUID
GROUP BY clp.user_id, p.email, c.name, clp.points;
*/








