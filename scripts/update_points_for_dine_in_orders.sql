-- =====================================================
-- UPDATE LOYALTY POINTS: DINE-IN ORDERS GET 2.5% INSTEAD OF 5%
-- =====================================================
-- This script updates the points calculation so that:
-- - Delivery/Takeaway orders: 5 points per ₹100 (5%)
-- - Dine-in/Table orders: 2.5 points per ₹100 (2.5%)
-- =====================================================

-- =====================================================
-- STEP 1: CREATE NEW FUNCTION WITH ORDER TYPE (KEEP OLD ONE FOR COMPATIBILITY)
-- =====================================================

-- First, create the new function with order type parameter
CREATE OR REPLACE FUNCTION calculate_points_earned(
    original_amount DECIMAL(10,2),
    order_type TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    -- Dine-in/Table orders: 2.5 points per ₹100 (2.5%)
    -- Delivery/Takeaway orders: 5 points per ₹100 (5%)
    IF LOWER(order_type) = 'dine_in' OR LOWER(order_type) = 'table' THEN
        RETURN FLOOR((original_amount / 100.0) * 2.5);
    ELSE
        RETURN FLOOR((original_amount / 100.0) * 5);
    END IF;
END;
$$;

-- Create overloaded function for backward compatibility (defaults to delivery = 5%)
CREATE OR REPLACE FUNCTION calculate_points_earned(
    original_amount DECIMAL(10,2)
)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    -- Default to delivery rate (5 points per ₹100) for backward compatibility
    RETURN calculate_points_earned(original_amount, 'delivery');
END;
$$;

COMMENT ON FUNCTION calculate_points_earned(DECIMAL, TEXT) IS 'Calculates points earned: 2.5 points per ₹100 for dine-in, 5 points per ₹100 for delivery/takeaway';
COMMENT ON FUNCTION calculate_points_earned(DECIMAL) IS 'Calculates points earned: 5 points per ₹100 (default for backward compatibility)';

-- =====================================================
-- STEP 2: DROP OLD AWARD POINTS FUNCTION AND CREATE NEW ONE
-- =====================================================

-- Drop old function with 4 parameters
DROP FUNCTION IF EXISTS award_points(UUID, UUID, UUID, DECIMAL);

-- Create new function with order type parameter
CREATE OR REPLACE FUNCTION award_points(
    p_user_id UUID,
    p_cafe_id UUID,
    p_order_id UUID,
    p_original_amount DECIMAL(10,2),
    p_order_type TEXT DEFAULT 'delivery'
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_points_earned INTEGER;
    v_expiry_date TIMESTAMP WITH TIME ZONE;
    v_points_rate TEXT;
BEGIN
    -- Calculate points based on order type
    v_points_earned := calculate_points_earned(p_original_amount, p_order_type);
    
    -- Determine points rate for description
    IF LOWER(p_order_type) = 'dine_in' OR LOWER(p_order_type) = 'table' THEN
        v_points_rate := '2.5 points per ₹100';
    ELSE
        v_points_rate := '5 points per ₹100';
    END IF;
    
    -- Skip if no points earned
    IF v_points_earned <= 0 THEN
        RETURN 0;
    END IF;
    
    -- Set expiry: 7 days from now
    v_expiry_date := NOW() + INTERVAL '7 days';
    
    -- Record earned transaction
    INSERT INTO public.cafe_loyalty_transactions (
        user_id,
        cafe_id,
        order_id,
        points_change,
        transaction_type,
        description,
        expiry_date
    ) VALUES (
        p_user_id,
        p_cafe_id,
        p_order_id,
        v_points_earned,
        'earned',
        'Earned ' || v_points_earned || ' points from ' || p_order_type || ' order (₹' || p_original_amount || ', ' || v_points_rate || ')',
        v_expiry_date
    );
    
    -- Update or create cafe_loyalty_points record
    INSERT INTO public.cafe_loyalty_points (
        user_id,
        cafe_id,
        points,
        total_spent
    ) VALUES (
        p_user_id,
        p_cafe_id,
        v_points_earned,
        p_original_amount
    )
    ON CONFLICT (user_id, cafe_id) 
    DO UPDATE SET 
        points = cafe_loyalty_points.points + v_points_earned,
        total_spent = cafe_loyalty_points.total_spent + p_original_amount,
        updated_at = NOW();
    
    -- Update order with points earned
    UPDATE public.orders
    SET points_earned = v_points_earned
    WHERE id = p_order_id;
    
    RETURN v_points_earned;
END;
$$;

COMMENT ON FUNCTION award_points IS 'Awards points after order completion: 2.5% for dine-in, 5% for delivery/takeaway';

-- =====================================================
-- STEP 3: UPDATE TRIGGER TO PASS ORDER TYPE
-- =====================================================

CREATE OR REPLACE FUNCTION handle_cafe_loyalty_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_original_amount DECIMAL(10,2);
    v_order_type TEXT;
BEGIN
    -- Only process when order status changes to 'completed'
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        -- Get original amount (before discounts)
        v_original_amount := COALESCE(NEW.original_total_amount, NEW.total_amount);
        
        -- Get order type (default to 'delivery' if null)
        v_order_type := COALESCE(NEW.order_type, 'delivery');
        
        -- Award points (with order type for different rates)
        PERFORM award_points(
            NEW.user_id,
            NEW.cafe_id,
            NEW.id,
            v_original_amount,
            v_order_type
        );
        
        RAISE NOTICE 'Points awarded for order %: user %, cafe %, amount %, type %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount, v_order_type,
            calculate_points_earned(v_original_amount, v_order_type);
    END IF;
    
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_cafe_loyalty_order_completion IS 'Awards points when order is completed: 2.5% for dine-in, 5% for delivery/takeaway';

-- =====================================================
-- STEP 4: GRANT PERMISSIONS
-- =====================================================

-- Grant for new function signatures
GRANT EXECUTE ON FUNCTION calculate_points_earned(DECIMAL, TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION award_points(UUID, UUID, UUID, DECIMAL, TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION handle_cafe_loyalty_order_completion() TO authenticated, anon;

-- Also grant for backward compatibility (old signature with default)
GRANT EXECUTE ON FUNCTION calculate_points_earned(DECIMAL) TO authenticated, anon;

-- =====================================================
-- STEP 5: VERIFY CHANGES
-- =====================================================

-- Test calculation for different order types
SELECT 
    'Test: ₹1000 delivery order' as test_case,
    calculate_points_earned(1000.00, 'delivery') as points_earned,
    'Expected: 50 points (5%)' as expected;

SELECT 
    'Test: ₹1000 dine-in order' as test_case,
    calculate_points_earned(1000.00, 'dine_in') as points_earned,
    'Expected: 25 points (2.5%)' as expected;

SELECT 
    'Test: ₹1000 takeaway order' as test_case,
    calculate_points_earned(1000.00, 'takeaway') as points_earned,
    'Expected: 50 points (5%)' as expected;

-- =====================================================
-- SUMMARY
-- =====================================================

SELECT '✅ Points system updated successfully!' as status;
SELECT 'Delivery/Takeaway: 5 points per ₹100 (5%)' as delivery_rate;
SELECT 'Dine-in/Table: 2.5 points per ₹100 (2.5%)' as dine_in_rate;

