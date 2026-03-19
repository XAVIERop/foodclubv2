-- Check and fix missing points for order CHA000725

-- Step 1: Check order details
SELECT 
    'ORDER DETAILS' as check_type,
    o.id as order_id,
    o.order_number,
    o.user_id,
    o.cafe_id,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    c.name as cafe_name,
    p.email as user_email
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
JOIN profiles p ON p.id = o.user_id
WHERE o.order_number = 'CHA000725';

-- Step 2: Check if points transaction exists
SELECT 
    'POINTS TRANSACTIONS' as check_type,
    clt.*,
    o.order_number
FROM cafe_loyalty_transactions clt
LEFT JOIN orders o ON o.id = clt.order_id
WHERE clt.order_id = (SELECT id FROM orders WHERE order_number = 'CHA000725')
ORDER BY clt.created_at DESC;

-- Step 3: Check current points balance for this user at CHATKARA
SELECT 
    'CURRENT BALANCE' as check_type,
    clp.*,
    c.name as cafe_name,
    p.email
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
JOIN profiles p ON p.id = clp.user_id
WHERE clp.user_id = (SELECT user_id FROM orders WHERE order_number = 'CHA000725')
  AND clp.cafe_id = (SELECT cafe_id FROM orders WHERE order_number = 'CHA000725');

-- Step 4: Calculate expected points
-- ₹250 original amount = 250 / 100 * 5 = 12.5 = 12 points (rounded down)
SELECT 
    'EXPECTED POINTS' as check_type,
    250.00 as original_amount,
    FLOOR((250.00 / 100.0) * 5) as expected_points;

-- Step 5: Manually award points (uncomment after verifying above)
/*
DO $$
DECLARE
    v_order_id UUID;
    v_user_id UUID;
    v_cafe_id UUID;
    v_original_amount DECIMAL(10,2);
    v_points_awarded INTEGER;
BEGIN
    -- Get order details
    SELECT id, user_id, cafe_id, original_total_amount
    INTO v_order_id, v_user_id, v_cafe_id, v_original_amount
    FROM orders
    WHERE order_number = 'CHA000725';
    
    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order CHA000725 not found';
    END IF;
    
    -- Award points
    SELECT award_points(
        v_user_id,
        v_cafe_id,
        v_order_id,
        COALESCE(v_original_amount, 250.00)
    ) INTO v_points_awarded;
    
    -- Update order to reflect points earned
    UPDATE orders
    SET points_earned = v_points_awarded
    WHERE id = v_order_id;
    
    RAISE NOTICE 'Awarded % points for order CHA000725', v_points_awarded;
END $$;
*/

-- Step 6: Verify points after awarding
SELECT 
    'AFTER FIX' as check_type,
    clp.points as total_points,
    clt.points_change,
    clt.transaction_type,
    clt.expiry_date,
    o.order_number
FROM cafe_loyalty_points clp
JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
JOIN orders o ON o.id = clt.order_id
WHERE clp.user_id = (SELECT user_id FROM orders WHERE order_number = 'CHA000725')
  AND clp.cafe_id = (SELECT cafe_id FROM orders WHERE order_number = 'CHA000725')
ORDER BY clt.created_at DESC
LIMIT 5;


-- Step 1: Check order details
SELECT 
    'ORDER DETAILS' as check_type,
    o.id as order_id,
    o.order_number,
    o.user_id,
    o.cafe_id,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    c.name as cafe_name,
    p.email as user_email
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
JOIN profiles p ON p.id = o.user_id
WHERE o.order_number = 'CHA000725';

-- Step 2: Check if points transaction exists
SELECT 
    'POINTS TRANSACTIONS' as check_type,
    clt.*,
    o.order_number
FROM cafe_loyalty_transactions clt
LEFT JOIN orders o ON o.id = clt.order_id
WHERE clt.order_id = (SELECT id FROM orders WHERE order_number = 'CHA000725')
ORDER BY clt.created_at DESC;

-- Step 3: Check current points balance for this user at CHATKARA
SELECT 
    'CURRENT BALANCE' as check_type,
    clp.*,
    c.name as cafe_name,
    p.email
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
JOIN profiles p ON p.id = clp.user_id
WHERE clp.user_id = (SELECT user_id FROM orders WHERE order_number = 'CHA000725')
  AND clp.cafe_id = (SELECT cafe_id FROM orders WHERE order_number = 'CHA000725');

-- Step 4: Calculate expected points
-- ₹250 original amount = 250 / 100 * 5 = 12.5 = 12 points (rounded down)
SELECT 
    'EXPECTED POINTS' as check_type,
    250.00 as original_amount,
    FLOOR((250.00 / 100.0) * 5) as expected_points;

-- Step 5: Manually award points (uncomment after verifying above)
/*
DO $$
DECLARE
    v_order_id UUID;
    v_user_id UUID;
    v_cafe_id UUID;
    v_original_amount DECIMAL(10,2);
    v_points_awarded INTEGER;
BEGIN
    -- Get order details
    SELECT id, user_id, cafe_id, original_total_amount
    INTO v_order_id, v_user_id, v_cafe_id, v_original_amount
    FROM orders
    WHERE order_number = 'CHA000725';
    
    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order CHA000725 not found';
    END IF;
    
    -- Award points
    SELECT award_points(
        v_user_id,
        v_cafe_id,
        v_order_id,
        COALESCE(v_original_amount, 250.00)
    ) INTO v_points_awarded;
    
    -- Update order to reflect points earned
    UPDATE orders
    SET points_earned = v_points_awarded
    WHERE id = v_order_id;
    
    RAISE NOTICE 'Awarded % points for order CHA000725', v_points_awarded;
END $$;
*/

-- Step 6: Verify points after awarding
SELECT 
    'AFTER FIX' as check_type,
    clp.points as total_points,
    clt.points_change,
    clt.transaction_type,
    clt.expiry_date,
    o.order_number
FROM cafe_loyalty_points clp
JOIN cafe_loyalty_transactions clt ON clt.user_id = clp.user_id AND clt.cafe_id = clp.cafe_id
JOIN orders o ON o.id = clt.order_id
WHERE clp.user_id = (SELECT user_id FROM orders WHERE order_number = 'CHA000725')
  AND clp.cafe_id = (SELECT cafe_id FROM orders WHERE order_number = 'CHA000725')
ORDER BY clt.created_at DESC
LIMIT 5;











