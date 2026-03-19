-- Complete fix: Create trigger + Award points for CHA000725

-- =====================================================
-- STEP 1: Create the missing trigger
-- =====================================================

-- Drop any existing triggers
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;

-- Create the trigger function
CREATE OR REPLACE FUNCTION handle_cafe_loyalty_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_original_amount DECIMAL(10,2);
BEGIN
    -- Only process when order status changes to 'completed'
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        -- Get original amount (before discounts)
        v_original_amount := COALESCE(NEW.original_total_amount, NEW.total_amount);
        
        -- Award points (with 7-day expiry)
        PERFORM award_points(
            NEW.user_id,
            NEW.cafe_id,
            NEW.id,
            v_original_amount
        );
        
        -- Update points_earned in the order
        UPDATE orders
        SET points_earned = calculate_points_earned(v_original_amount)
        WHERE id = NEW.id;
        
        RAISE NOTICE '✅ Points awarded for order %: user %, cafe %, amount %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount,
            calculate_points_earned(v_original_amount);
    END IF;
    
    RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER handle_cafe_loyalty_order_completion
    AFTER UPDATE OF status ON public.orders
    FOR EACH ROW
    WHEN (NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed'))
    EXECUTE FUNCTION handle_cafe_loyalty_order_completion();

-- Grant permissions
GRANT EXECUTE ON FUNCTION handle_cafe_loyalty_order_completion() TO authenticated, anon;

-- =====================================================
-- STEP 2: Manually award points for CHA000725
-- =====================================================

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
    
    RAISE NOTICE 'Found order CHA000725: ID=%, User=%, Cafe=%, Original Amount=₹%', 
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
END $$;

-- =====================================================
-- STEP 3: Verify everything
-- =====================================================

-- Verify trigger exists
SELECT 
    'TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    CASE WHEN tgenabled = 'O' THEN '✅ Enabled' ELSE '❌ Disabled' END as status
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';

-- Verify points for CHA000725
SELECT 
    'ORDER POINTS' as check_type,
    o.order_number,
    o.points_earned,
    o.original_total_amount,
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


-- =====================================================
-- STEP 1: Create the missing trigger
-- =====================================================

-- Drop any existing triggers
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;

-- Create the trigger function
CREATE OR REPLACE FUNCTION handle_cafe_loyalty_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_original_amount DECIMAL(10,2);
BEGIN
    -- Only process when order status changes to 'completed'
    IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
        -- Get original amount (before discounts)
        v_original_amount := COALESCE(NEW.original_total_amount, NEW.total_amount);
        
        -- Award points (with 7-day expiry)
        PERFORM award_points(
            NEW.user_id,
            NEW.cafe_id,
            NEW.id,
            v_original_amount
        );
        
        -- Update points_earned in the order
        UPDATE orders
        SET points_earned = calculate_points_earned(v_original_amount)
        WHERE id = NEW.id;
        
        RAISE NOTICE '✅ Points awarded for order %: user %, cafe %, amount %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount,
            calculate_points_earned(v_original_amount);
    END IF;
    
    RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER handle_cafe_loyalty_order_completion
    AFTER UPDATE OF status ON public.orders
    FOR EACH ROW
    WHEN (NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed'))
    EXECUTE FUNCTION handle_cafe_loyalty_order_completion();

-- Grant permissions
GRANT EXECUTE ON FUNCTION handle_cafe_loyalty_order_completion() TO authenticated, anon;

-- =====================================================
-- STEP 2: Manually award points for CHA000725
-- =====================================================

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
    
    RAISE NOTICE 'Found order CHA000725: ID=%, User=%, Cafe=%, Original Amount=₹%', 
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
END $$;

-- =====================================================
-- STEP 3: Verify everything
-- =====================================================

-- Verify trigger exists
SELECT 
    'TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    CASE WHEN tgenabled = 'O' THEN '✅ Enabled' ELSE '❌ Disabled' END as status
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';

-- Verify points for CHA000725
SELECT 
    'ORDER POINTS' as check_type,
    o.order_number,
    o.points_earned,
    o.original_total_amount,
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








