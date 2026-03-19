-- Create the trigger for awarding points when orders are completed
-- This trigger was missing, which is why points weren't being awarded

-- First, drop any existing trigger with similar name
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;

-- Create the trigger function (if it doesn't exist)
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
        
        RAISE NOTICE 'Points awarded for order %: user %, cafe %, amount %, points %', 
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

-- Verify trigger was created
SELECT 
    'TRIGGER CREATED' as status,
    tgname as trigger_name,
    tgenabled as is_enabled,
    CASE WHEN tgenabled = 'O' THEN 'Enabled' ELSE 'Disabled' END as status_text
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';

-- This trigger was missing, which is why points weren't being awarded

-- First, drop any existing trigger with similar name
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;

-- Create the trigger function (if it doesn't exist)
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
        
        RAISE NOTICE 'Points awarded for order %: user %, cafe %, amount %, points %', 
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

-- Verify trigger was created
SELECT 
    'TRIGGER CREATED' as status,
    tgname as trigger_name,
    tgenabled as is_enabled,
    CASE WHEN tgenabled = 'O' THEN 'Enabled' ELSE 'Disabled' END as status_text
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';








