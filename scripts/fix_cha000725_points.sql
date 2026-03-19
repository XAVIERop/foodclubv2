-- Fix missing points for order CHA000725
-- This will manually award the points that should have been awarded automatically

DO $$
DECLARE
    v_order_id UUID;
    v_user_id UUID;
    v_cafe_id UUID;
    v_original_amount DECIMAL(10,2);
    v_points_awarded INTEGER;
BEGIN
    -- Get order details
    SELECT id, user_id, cafe_id, COALESCE(original_total_amount, total_amount)
    INTO v_order_id, v_user_id, v_cafe_id, v_original_amount
    FROM orders
    WHERE order_number = 'CHA000725';
    
    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order CHA000725 not found';
    END IF;
    
    RAISE NOTICE 'Found order: ID=%, User=%, Cafe=%, Original Amount=%', 
                 v_order_id, v_user_id, v_cafe_id, v_original_amount;
    
    -- Award points using the award_points function
    SELECT award_points(
        v_user_id,
        v_cafe_id,
        v_order_id,
        v_original_amount
    ) INTO v_points_awarded;
    
    -- Update order to reflect points earned
    UPDATE orders
    SET points_earned = v_points_awarded
    WHERE id = v_order_id;
    
    RAISE NOTICE '✅ Awarded % points for order CHA000725 (₹% original amount)', 
                 v_points_awarded, v_original_amount;
    
    -- Verify points were created
    RAISE NOTICE 'Verifying points transaction...';
    PERFORM 1 FROM cafe_loyalty_transactions 
    WHERE order_id = v_order_id 
      AND transaction_type = 'earned';
    
    IF FOUND THEN
        RAISE NOTICE '✅ Points transaction created successfully';
    ELSE
        RAISE WARNING '⚠️ Points transaction not found - check award_points function';
    END IF;
END $$;

-- Verify the fix
SELECT 
    'VERIFICATION' as status,
    o.order_number,
    o.points_earned,
    clp.points as user_points_balance,
    clt.points_change as transaction_points,
    clt.transaction_type,
    clt.expiry_date,
    c.name as cafe_name
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
LEFT JOIN cafe_loyalty_points clp ON clp.user_id = o.user_id AND clp.cafe_id = o.cafe_id
LEFT JOIN cafe_loyalty_transactions clt ON clt.order_id = o.id AND clt.transaction_type = 'earned'
WHERE o.order_number = 'CHA000725';

-- This will manually award the points that should have been awarded automatically

DO $$
DECLARE
    v_order_id UUID;
    v_user_id UUID;
    v_cafe_id UUID;
    v_original_amount DECIMAL(10,2);
    v_points_awarded INTEGER;
BEGIN
    -- Get order details
    SELECT id, user_id, cafe_id, COALESCE(original_total_amount, total_amount)
    INTO v_order_id, v_user_id, v_cafe_id, v_original_amount
    FROM orders
    WHERE order_number = 'CHA000725';
    
    IF v_order_id IS NULL THEN
        RAISE EXCEPTION 'Order CHA000725 not found';
    END IF;
    
    RAISE NOTICE 'Found order: ID=%, User=%, Cafe=%, Original Amount=%', 
                 v_order_id, v_user_id, v_cafe_id, v_original_amount;
    
    -- Award points using the award_points function
    SELECT award_points(
        v_user_id,
        v_cafe_id,
        v_order_id,
        v_original_amount
    ) INTO v_points_awarded;
    
    -- Update order to reflect points earned
    UPDATE orders
    SET points_earned = v_points_awarded
    WHERE id = v_order_id;
    
    RAISE NOTICE '✅ Awarded % points for order CHA000725 (₹% original amount)', 
                 v_points_awarded, v_original_amount;
    
    -- Verify points were created
    RAISE NOTICE 'Verifying points transaction...';
    PERFORM 1 FROM cafe_loyalty_transactions 
    WHERE order_id = v_order_id 
      AND transaction_type = 'earned';
    
    IF FOUND THEN
        RAISE NOTICE '✅ Points transaction created successfully';
    ELSE
        RAISE WARNING '⚠️ Points transaction not found - check award_points function';
    END IF;
END $$;

-- Verify the fix
SELECT 
    'VERIFICATION' as status,
    o.order_number,
    o.points_earned,
    clp.points as user_points_balance,
    clt.points_change as transaction_points,
    clt.transaction_type,
    clt.expiry_date,
    c.name as cafe_name
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
LEFT JOIN cafe_loyalty_points clp ON clp.user_id = o.user_id AND clp.cafe_id = o.cafe_id
LEFT JOIN cafe_loyalty_transactions clt ON clt.order_id = o.id AND clt.transaction_type = 'earned'
WHERE o.order_number = 'CHA000725';











