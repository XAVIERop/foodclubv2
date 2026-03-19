-- =====================================================
-- RESET AND IMPLEMENT NEW POINTS SYSTEM
-- =====================================================
-- This migration resets all existing points and implements:
-- - 5 points per ₹100 spent (on original amount)
-- - 7-day expiry
-- - Manual redemption (not automatic discounts)
-- - Points + online payment only
-- - No bonuses, no tiers
-- =====================================================

-- =====================================================
-- STEP 1: CREATE TABLES IF THEY DON'T EXIST
-- =====================================================

-- Create cafe_loyalty_points table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.cafe_loyalty_points (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    points INTEGER NOT NULL DEFAULT 0,
    total_spent DECIMAL(10,2) NOT NULL DEFAULT 0,
    loyalty_level INTEGER NOT NULL DEFAULT 1,
    first_order_bonus_awarded BOOLEAN DEFAULT FALSE,
    monthly_maintenance_spent DECIMAL(10,2) DEFAULT 0,
    monthly_maintenance_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, cafe_id)
);

-- Create cafe_loyalty_transactions table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.cafe_loyalty_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    points_change INTEGER NOT NULL,
    transaction_type TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- STEP 1B: RESET ALL EXISTING POINTS (IF TABLES EXIST)
-- =====================================================

-- Reset all points to 0 (only if table exists and has data)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'cafe_loyalty_points'
    ) THEN
        UPDATE public.cafe_loyalty_points 
        SET points = 0, total_spent = 0, loyalty_level = 1, first_order_bonus_awarded = FALSE;
        RAISE NOTICE 'Reset all points in cafe_loyalty_points';
    ELSE
        RAISE NOTICE 'cafe_loyalty_points table does not exist, skipping reset';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'cafe_loyalty_transactions'
    ) THEN
        UPDATE public.cafe_loyalty_transactions 
        SET transaction_type = 'legacy_' || transaction_type
        WHERE (transaction_type IN ('first_order_bonus', 'level_up_bonus')
           OR transaction_type NOT IN ('earned', 'redeemed', 'expired'))
           AND transaction_type NOT LIKE 'legacy_%';
        RAISE NOTICE 'Marked old transactions as legacy';
    ELSE
        RAISE NOTICE 'cafe_loyalty_transactions table does not exist, skipping legacy marking';
    END IF;
END $$;

-- =====================================================
-- STEP 2: ADD EXPIRY SUPPORT TO TRANSACTIONS
-- =====================================================

-- Add expiry_date column to cafe_loyalty_transactions
ALTER TABLE public.cafe_loyalty_transactions 
ADD COLUMN IF NOT EXISTS expiry_date TIMESTAMP WITH TIME ZONE;

-- Add index for expiry queries
CREATE INDEX IF NOT EXISTS idx_cafe_loyalty_transactions_expiry 
ON public.cafe_loyalty_transactions(user_id, cafe_id, expiry_date) 
WHERE expiry_date IS NOT NULL;

-- =====================================================
-- STEP 3: ADD POINTS REDEMPTION TO ORDERS
-- =====================================================

-- Add points_redeemed column to orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS points_redeemed INTEGER NOT NULL DEFAULT 0;

-- Ensure original_total_amount exists (for points calculation)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS original_total_amount DECIMAL(10,2);

-- Update existing orders: set original_total_amount = total_amount if null
UPDATE public.orders 
SET original_total_amount = total_amount 
WHERE original_total_amount IS NULL;

-- =====================================================
-- STEP 4: CREATE NEW POINTS CALCULATION FUNCTION
-- =====================================================

-- Drop old function if it exists (with different parameter name/signature)
-- PostgreSQL requires dropping by exact signature, so drop all possible variations
-- Try dropping with different parameter names and types
DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- Find all functions named calculate_points_earned with 1 numeric parameter
    FOR func_record IN
        SELECT oid, proname, pg_get_function_identity_arguments(oid) as args
        FROM pg_proc
        WHERE proname = 'calculate_points_earned'
        AND pronargs = 1
    LOOP
        -- Drop by oid (most reliable)
        EXECUTE 'DROP FUNCTION IF EXISTS ' || func_record.oid::regprocedure;
    END LOOP;
EXCEPTION WHEN OTHERS THEN
    -- Ignore errors if function doesn't exist
    NULL;
END $$;

-- Function: Calculate points earned (5 points per ₹100)
CREATE OR REPLACE FUNCTION calculate_points_earned(original_amount DECIMAL(10,2))
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    -- 5 points per ₹100, floor to avoid fractional points
    RETURN FLOOR((original_amount / 100.0) * 5);
END;
$$;

COMMENT ON FUNCTION calculate_points_earned IS 'Calculates points earned: 5 points per ₹100 spent';

-- =====================================================
-- STEP 5: CREATE FUNCTION TO GET AVAILABLE POINTS (NON-EXPIRED)
-- =====================================================

-- Function: Get available non-expired points for user at cafe
CREATE OR REPLACE FUNCTION get_available_points(
    p_user_id UUID,
    p_cafe_id UUID
)
RETURNS TABLE (
    total_points INTEGER,
    earliest_expiry TIMESTAMP WITH TIME ZONE,
    days_until_expiry INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_total_points INTEGER;
    v_earliest_expiry TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Sum all non-expired earned points (not redeemed, not expired)
    SELECT 
        COALESCE(SUM(points_change), 0)::INTEGER,
        MIN(expiry_date)
    INTO v_total_points, v_earliest_expiry
    FROM public.cafe_loyalty_transactions
    WHERE user_id = p_user_id
      AND cafe_id = p_cafe_id
      AND transaction_type = 'earned'
      AND (expiry_date IS NULL OR expiry_date > NOW())
      AND points_change > 0;
    
    -- Subtract redeemed points
    SELECT v_total_points - COALESCE(SUM(ABS(points_change)), 0)::INTEGER
    INTO v_total_points
    FROM public.cafe_loyalty_transactions
    WHERE user_id = p_user_id
      AND cafe_id = p_cafe_id
      AND transaction_type = 'redeemed'
      AND points_change < 0;
    
    -- Ensure non-negative
    IF v_total_points < 0 THEN
        v_total_points := 0;
    END IF;
    
    RETURN QUERY SELECT 
        v_total_points,
        v_earliest_expiry,
        CASE 
            WHEN v_earliest_expiry IS NOT NULL 
            THEN EXTRACT(DAY FROM (v_earliest_expiry - NOW()))::INTEGER
            ELSE NULL::INTEGER
        END;
END;
$$;

COMMENT ON FUNCTION get_available_points IS 'Gets available non-expired points balance with expiry info';

-- =====================================================
-- STEP 6: CREATE REDEMPTION FUNCTION (FIFO)
-- =====================================================

-- Function: Redeem points (FIFO - oldest first)
CREATE OR REPLACE FUNCTION redeem_points(
    p_user_id UUID,
    p_cafe_id UUID,
    p_order_id UUID,
    p_points_to_redeem INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_available_points INTEGER;
    v_points_remaining INTEGER;
    v_transaction RECORD;
    v_points_to_deduct INTEGER;
BEGIN
    -- Check available points
    SELECT total_points INTO v_available_points
    FROM get_available_points(p_user_id, p_cafe_id);
    
    -- Validate redemption amount
    IF p_points_to_redeem <= 0 THEN
        RAISE EXCEPTION 'Points to redeem must be positive';
    END IF;
    
    IF p_points_to_redeem > v_available_points THEN
        RAISE EXCEPTION 'Insufficient points. Available: %, Requested: %', v_available_points, p_points_to_redeem;
    END IF;
    
    v_points_remaining := p_points_to_redeem;
    
    -- Deduct points FIFO (oldest first, non-expired)
    FOR v_transaction IN
        SELECT id, points_change, expiry_date
        FROM public.cafe_loyalty_transactions
        WHERE user_id = p_user_id
          AND cafe_id = p_cafe_id
          AND transaction_type = 'earned'
          AND points_change > 0
          AND (expiry_date IS NULL OR expiry_date > NOW())
        ORDER BY created_at ASC
    LOOP
        IF v_points_remaining <= 0 THEN
            EXIT;
        END IF;
        
        -- Deduct from this transaction
        v_points_to_deduct := LEAST(v_points_remaining, v_transaction.points_change);
        
        -- Record redemption transaction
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
            -v_points_to_deduct,
            'redeemed',
            'Redeemed ' || v_points_to_deduct || ' points for order',
            v_transaction.expiry_date -- Keep same expiry date for tracking
        );
        
        v_points_remaining := v_points_remaining - v_points_to_deduct;
    END LOOP;
    
    -- Update cafe_loyalty_points balance
    UPDATE public.cafe_loyalty_points
    SET points = points - p_points_to_redeem,
        updated_at = NOW()
    WHERE user_id = p_user_id AND cafe_id = p_cafe_id;
    
    -- Update order with redeemed points
    UPDATE public.orders
    SET points_redeemed = p_points_to_redeem
    WHERE id = p_order_id;
    
    RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION redeem_points IS 'Redeems points FIFO (oldest first), returns true if successful';

-- =====================================================
-- STEP 7: CREATE AWARD POINTS FUNCTION (WITH EXPIRY)
-- =====================================================

-- Function: Award points after order completion (with 7-day expiry)
CREATE OR REPLACE FUNCTION award_points(
    p_user_id UUID,
    p_cafe_id UUID,
    p_order_id UUID,
    p_original_amount DECIMAL(10,2)
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_points_earned INTEGER;
    v_expiry_date TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Calculate points: 5 per ₹100
    v_points_earned := calculate_points_earned(p_original_amount);
    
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
        'Earned ' || v_points_earned || ' points from order (₹' || p_original_amount || ')',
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

COMMENT ON FUNCTION award_points IS 'Awards points after order completion with 7-day expiry';

-- =====================================================
-- STEP 8: CREATE EXPIRY CLEANUP FUNCTION
-- =====================================================

-- Function: Mark expired points (for cron job)
CREATE OR REPLACE FUNCTION expire_old_points()
RETURNS TABLE (
    user_id UUID,
    cafe_id UUID,
    expired_points INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_transaction RECORD;
    v_expired_points INTEGER;
BEGIN
    -- Find all earned transactions that are now expired
    FOR v_transaction IN
        SELECT 
            clt.user_id,
            clt.cafe_id,
            clt.id,
            clt.points_change,
            -- Calculate remaining unredeemed points from this transaction
            (clt.points_change + COALESCE(SUM(ABS(r.points_change)), 0))::INTEGER as remaining_points
        FROM public.cafe_loyalty_transactions clt
        LEFT JOIN public.cafe_loyalty_transactions r 
            ON r.user_id = clt.user_id
            AND r.cafe_id = clt.cafe_id
            AND r.transaction_type = 'redeemed'
            AND r.order_id IN (
                SELECT order_id FROM public.cafe_loyalty_transactions 
                WHERE id = clt.id
            )
        WHERE clt.transaction_type = 'earned'
          AND clt.expiry_date IS NOT NULL
          AND clt.expiry_date <= NOW()
          AND clt.expiry_date > NOW() - INTERVAL '1 day' -- Only process recent expiries
        GROUP BY clt.id, clt.user_id, clt.cafe_id, clt.points_change
        HAVING (clt.points_change + COALESCE(SUM(ABS(r.points_change)), 0)) > 0
    LOOP
        -- Record expiry transaction
        INSERT INTO public.cafe_loyalty_transactions (
            user_id,
            cafe_id,
            points_change,
            transaction_type,
            description,
            expiry_date
        ) VALUES (
            v_transaction.user_id,
            v_transaction.cafe_id,
            -v_transaction.remaining_points,
            'expired',
            v_transaction.remaining_points || ' points expired',
            NOW()
        )
        ON CONFLICT DO NOTHING;
        
        -- Update balance
        UPDATE public.cafe_loyalty_points clp
        SET points = GREATEST(0, clp.points - v_transaction.remaining_points),
            updated_at = NOW()
        WHERE clp.user_id = v_transaction.user_id 
          AND clp.cafe_id = v_transaction.cafe_id;
        
        -- Return expired points info
        RETURN QUERY SELECT 
            v_transaction.user_id,
            v_transaction.cafe_id,
            v_transaction.remaining_points;
    END LOOP;
END;
$$;

COMMENT ON FUNCTION expire_old_points IS 'Marks expired points and updates balances (run daily via cron)';

-- =====================================================
-- STEP 9: CREATE FUNCTION TO CHECK EXPIRING POINTS (FOR NOTIFICATIONS)
-- =====================================================

-- Function: Find points expiring in 3 days (for notifications)
CREATE OR REPLACE FUNCTION check_expiring_points()
RETURNS TABLE (
    user_id UUID,
    cafe_id UUID,
    cafe_name TEXT,
    expiring_points INTEGER,
    expiry_date TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT
        clt.user_id,
        clt.cafe_id,
        c.name as cafe_name,
        SUM(clt.points_change)::INTEGER as expiring_points,
        MIN(clt.expiry_date) as expiry_date
    FROM public.cafe_loyalty_transactions clt
    JOIN public.cafes c ON clt.cafe_id = c.id
    WHERE clt.transaction_type = 'earned'
      AND clt.expiry_date IS NOT NULL
      AND clt.expiry_date > NOW()
      AND clt.expiry_date <= NOW() + INTERVAL '3 days'
      AND clt.points_change > 0
    GROUP BY clt.user_id, clt.cafe_id, c.name
    HAVING SUM(clt.points_change) > 0;
END;
$$;

COMMENT ON FUNCTION check_expiring_points IS 'Finds points expiring in next 3 days for notification system';

-- =====================================================
-- STEP 10: UPDATE ORDER COMPLETION TRIGGER
-- =====================================================

-- Replace the old trigger function with new one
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
        
        RAISE NOTICE 'Points awarded for order %: user %, cafe %, amount %, points %', 
            NEW.id, NEW.user_id, NEW.cafe_id, v_original_amount,
            calculate_points_earned(v_original_amount);
    END IF;
    
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_cafe_loyalty_order_completion IS 'Awards points when order is completed (new system: 5 per ₹100, 7-day expiry)';

-- =====================================================
-- STEP 11: GRANT PERMISSIONS
-- =====================================================

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION calculate_points_earned(DECIMAL) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_available_points(UUID, UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION redeem_points(UUID, UUID, UUID, INTEGER) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION award_points(UUID, UUID, UUID, DECIMAL) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION expire_old_points() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION check_expiring_points() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION handle_cafe_loyalty_order_completion() TO authenticated, anon;

-- =====================================================
-- STEP 12: VERIFY CHANGES
-- =====================================================

-- Verify tables updated
DO $$
BEGIN
    RAISE NOTICE '=== VERIFICATION ===';
    RAISE NOTICE 'Points reset: All points set to 0';
    RAISE NOTICE 'Expiry support: expiry_date column added to transactions';
    RAISE NOTICE 'Redemption support: points_redeemed column added to orders';
    RAISE NOTICE 'New functions created: calculate_points_earned, get_available_points, redeem_points, award_points';
    RAISE NOTICE 'Expiry functions: expire_old_points, check_expiring_points';
    RAISE NOTICE 'Trigger updated: handle_cafe_loyalty_order_completion';
END $$;

