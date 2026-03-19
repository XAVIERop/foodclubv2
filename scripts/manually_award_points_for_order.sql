-- Manually award points for a completed order
-- Use this if points weren't awarded automatically

-- Step 1: Find the order (replace ORDER_NUMBER with actual order number)
SELECT 
    o.id as order_id,
    o.order_number,
    o.user_id,
    o.cafe_id,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    c.name as cafe_name
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
WHERE o.order_number = 'ORDER_NUMBER_HERE'  -- Replace with actual order number
   OR o.id = 'ORDER_UUID_HERE'::UUID;  -- Or use order UUID

-- Step 2: Manually award points (replace ORDER_UUID, USER_UUID, CAFE_UUID)
-- Uncomment and replace UUIDs after running Step 1:
/*
SELECT award_points(
    p_user_id := 'USER_UUID_HERE'::UUID,
    p_cafe_id := 'CAFE_UUID_HERE'::UUID,
    p_order_id := 'ORDER_UUID_HERE'::UUID,
    p_original_amount := 260.00  -- Replace with actual original_total_amount from Step 1
);

-- Verify points were awarded
SELECT 
    clp.points as total_points,
    clt.points_change,
    clt.transaction_type,
    clt.expiry_date,
    clt.created_at
FROM cafe_loyalty_points clp
LEFT JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
WHERE clp.user_id = 'USER_UUID_HERE'::UUID
  AND clp.cafe_id = 'CAFE_UUID_HERE'::UUID
ORDER BY clt.created_at DESC
LIMIT 5;
*/

-- Use this if points weren't awarded automatically

-- Step 1: Find the order (replace ORDER_NUMBER with actual order number)
SELECT 
    o.id as order_id,
    o.order_number,
    o.user_id,
    o.cafe_id,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    c.name as cafe_name
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
WHERE o.order_number = 'ORDER_NUMBER_HERE'  -- Replace with actual order number
   OR o.id = 'ORDER_UUID_HERE'::UUID;  -- Or use order UUID

-- Step 2: Manually award points (replace ORDER_UUID, USER_UUID, CAFE_UUID)
-- Uncomment and replace UUIDs after running Step 1:
/*
SELECT award_points(
    p_user_id := 'USER_UUID_HERE'::UUID,
    p_cafe_id := 'CAFE_UUID_HERE'::UUID,
    p_order_id := 'ORDER_UUID_HERE'::UUID,
    p_original_amount := 260.00  -- Replace with actual original_total_amount from Step 1
);

-- Verify points were awarded
SELECT 
    clp.points as total_points,
    clt.points_change,
    clt.transaction_type,
    clt.expiry_date,
    clt.created_at
FROM cafe_loyalty_points clp
LEFT JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
WHERE clp.user_id = 'USER_UUID_HERE'::UUID
  AND clp.cafe_id = 'CAFE_UUID_HERE'::UUID
ORDER BY clt.created_at DESC
LIMIT 5;
*/











