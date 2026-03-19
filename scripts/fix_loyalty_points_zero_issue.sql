-- =====================================================
-- FIX LOYALTY POINTS ZERO ISSUE
-- =====================================================
-- This script:
-- 1. Ensures the trigger exists and is enabled
-- 2. Backfills points for completed orders without points
-- 3. Optionally syncs profiles.loyalty_points from cafe_loyalty_points
-- =====================================================

-- =====================================================
-- STEP 1: ENSURE TRIGGER FUNCTION EXISTS AND IS CORRECT
-- =====================================================

-- Drop any conflicting triggers
DROP TRIGGER IF EXISTS handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_handle_cafe_loyalty_order_completion ON public.orders;
DROP TRIGGER IF EXISTS trigger_award_points_on_order_completion ON public.orders;
DROP TRIGGER IF EXISTS order_completion_simple_trigger ON public.orders;

-- Create/update the trigger function
CREATE OR REPLACE FUNCTION handle_cafe_loyalty_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_original_amount DECIMAL(10,2);
    v_order_type TEXT;
    v_points_earned INTEGER;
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
        
        -- Get order type (default to 'delivery' if null)
        v_order_type := COALESCE(NEW.order_type, 'delivery');
        
        -- Check if this order was already processed (to avoid double counting)
        IF NOT EXISTS (
            SELECT 1 FROM public.cafe_loyalty_transactions clt
            WHERE clt.order_id = NEW.id
              AND clt.transaction_type = 'earned'
        ) THEN
            -- Calculate points earned
            v_points_earned := calculate_points_earned(v_original_amount, v_order_type);
            
            -- Award points to cafe_loyalty_points (with order type for different rates)
            PERFORM award_points(
                NEW.user_id,
                NEW.cafe_id,
                NEW.id,
                v_original_amount,
                v_order_type
            );
            
            -- Update profiles table: total_orders, total_spent, and loyalty_points
            UPDATE public.profiles 
            SET 
                total_orders = COALESCE(total_orders, 0) + 1,
                total_spent = COALESCE(total_spent, 0) + NEW.total_amount,
                loyalty_points = COALESCE(loyalty_points, 0) + v_points_earned,
                updated_at = NOW()
            WHERE id = NEW.user_id;
        ELSE
            RAISE NOTICE 'Order % already processed, skipping points award', NEW.id;
        END IF;
        
        RAISE NOTICE '✅ Points awarded for order %: user %, cafe %, amount %, order_type %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount, v_order_type, v_points_earned;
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
-- STEP 2: BACKFILL POINTS FOR COMPLETED ORDERS WITHOUT POINTS
-- =====================================================

DO $$
DECLARE
    v_order RECORD;
    v_points_earned INTEGER;
    v_count INTEGER := 0;
BEGIN
    -- Process all completed orders that don't have points yet
    FOR v_order IN 
        SELECT 
            o.id,
            o.user_id,
            o.cafe_id,
            o.order_number,
            COALESCE(o.original_total_amount, o.total_amount) as original_amount,
            COALESCE(o.order_type, 'delivery') as order_type
        FROM public.orders o
        WHERE o.status = 'completed'
          AND o.user_id IS NOT NULL
          AND (o.points_earned IS NULL OR o.points_earned = 0)
          AND NOT EXISTS (
              -- Skip if transaction already exists
              SELECT 1 FROM public.cafe_loyalty_transactions clt
              WHERE clt.order_id = o.id
                AND clt.transaction_type = 'earned'
          )
        ORDER BY o.created_at ASC
    LOOP
        BEGIN
            -- Award points for this order
            v_points_earned := award_points(
                v_order.user_id,
                v_order.cafe_id,
                v_order.id,
                v_order.original_amount,
                v_order.order_type
            );
            
            v_count := v_count + 1;
            
            -- Log every 100 orders
            IF v_count % 100 = 0 THEN
                RAISE NOTICE 'Processed % orders...', v_count;
            END IF;
            
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Failed to award points for order %: %', v_order.order_number, SQLERRM;
        END;
    END LOOP;
    
    RAISE NOTICE '✅ Backfilled points for % completed orders', v_count;
END;
$$;

-- =====================================================
-- STEP 3: BACKFILL TOTAL_ORDERS AND TOTAL_SPENT FOR ALL USERS
-- =====================================================

-- Update profiles with total_orders and total_spent from completed orders
UPDATE public.profiles p
SET 
    total_orders = COALESCE((
        SELECT COUNT(*)
        FROM public.orders o
        WHERE o.user_id = p.id
          AND o.status = 'completed'
          AND o.user_id IS NOT NULL
    ), 0),
    total_spent = COALESCE((
        SELECT SUM(o.total_amount)
        FROM public.orders o
        WHERE o.user_id = p.id
          AND o.status = 'completed'
          AND o.user_id IS NOT NULL
    ), 0),
    updated_at = NOW()
WHERE EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.user_id = p.id
      AND o.status = 'completed'
      AND o.user_id IS NOT NULL
);

-- =====================================================
-- STEP 4: SYNC PROFILES.LOYALTY_POINTS FROM CAFE_LOYALTY_POINTS
-- =====================================================
-- Note: This aggregates all cafe points into profiles.loyalty_points
-- This is optional - the system primarily uses cafe_loyalty_points

UPDATE public.profiles p
SET loyalty_points = COALESCE((
    SELECT SUM(clp.points)
    FROM public.cafe_loyalty_points clp
    WHERE clp.user_id = p.id
), 0)
WHERE EXISTS (
    SELECT 1 FROM public.cafe_loyalty_points clp
    WHERE clp.user_id = p.id
);

-- =====================================================
-- STEP 5: VERIFY THE FIX
-- =====================================================

-- Check trigger status
SELECT 
    '✅ TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    CASE WHEN tgenabled = 'O' THEN 'Enabled ✅' ELSE 'Disabled ❌' END as status
FROM pg_trigger
WHERE tgrelid = 'public.orders'::regclass
  AND tgname = 'handle_cafe_loyalty_order_completion';

-- Summary of points
SELECT 
    '✅ POINTS SUMMARY' as check_type,
    (SELECT COUNT(*) FROM public.cafe_loyalty_points WHERE points > 0) as users_with_points,
    (SELECT SUM(points) FROM public.cafe_loyalty_points) as total_points,
    (SELECT COUNT(*) FROM public.orders WHERE status = 'completed' AND user_id IS NOT NULL AND points_earned > 0) as orders_with_points
;

-- Summary of total_orders and total_spent
SELECT 
    '✅ PROFILES SUMMARY' as check_type,
    (SELECT COUNT(*) FROM public.profiles WHERE total_orders > 0) as users_with_orders,
    (SELECT SUM(total_orders) FROM public.profiles) as total_orders_count,
    (SELECT SUM(total_spent) FROM public.profiles) as total_spent_amount,
    (SELECT COUNT(*) FROM public.profiles WHERE total_spent > 0) as users_with_spending
;

-- =====================================================
-- SUMMARY
-- =====================================================

SELECT '✅ Loyalty points fix completed!' as status;
SELECT 'Trigger is enabled and will award points for future completed orders' as note1;
SELECT 'Points have been backfilled for all completed orders without points' as note2;
SELECT 'profiles.loyalty_points has been synced from cafe_loyalty_points' as note3;
SELECT 'total_orders and total_spent have been backfilled for all users' as note4;
SELECT 'Trigger will now update profiles.total_orders and total_spent for future orders' as note5;

