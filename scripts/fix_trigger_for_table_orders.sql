-- =====================================================
-- Fix handle_cafe_loyalty_order_completion Trigger
-- =====================================================
-- This script fixes the trigger to handle table orders (NULL user_id)
-- Table orders should not award loyalty points

-- Drop existing trigger
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;

-- Create the fixed trigger function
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
        -- Skip if user_id is NULL (table orders/guest orders don't get loyalty points)
        IF NEW.user_id IS NULL THEN
            RAISE NOTICE 'Skipping points award for order %: user_id is NULL (table/guest order)', NEW.id;
            -- Still update points_earned to 0 for consistency
            UPDATE orders
            SET points_earned = 0
            WHERE id = NEW.id;
            RETURN NEW;
        END IF;
        
        -- Get original amount (before discounts)
        v_original_amount := COALESCE(NEW.original_total_amount, NEW.total_amount);
        
        -- Get order type for points calculation (default to 'delivery' if null)
        v_order_type := COALESCE(NEW.order_type, 'delivery');
        
        -- Award points (with 7-day expiry and order type)
        PERFORM award_points(
            NEW.user_id,
            NEW.cafe_id,
            NEW.id,
            v_original_amount,
            v_order_type
        );
        
        -- Update points_earned in the order
        UPDATE orders
        SET points_earned = calculate_points_earned(v_original_amount, v_order_type)
        WHERE id = NEW.id;
        
        RAISE NOTICE '✅ Points awarded for order %: user %, cafe %, amount %, order_type %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount, v_order_type,
            calculate_points_earned(v_original_amount, v_order_type);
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
    'TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    CASE WHEN tgenabled = 'O' THEN '✅ Enabled' ELSE '❌ Disabled' END as status
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';

COMMENT ON FUNCTION handle_cafe_loyalty_order_completion() IS 'Awards loyalty points when orders are completed. Skips orders with NULL user_id (table/guest orders).';

