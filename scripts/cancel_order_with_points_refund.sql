-- =====================================================
-- COMPREHENSIVE ORDER CANCELLATION WITH POINTS REFUND
-- =====================================================
-- This script creates/updates the cancel_order_with_reason function
-- to properly handle points refunds when orders are cancelled
-- =====================================================

-- Drop existing function to recreate with points handling
DROP FUNCTION IF EXISTS public.cancel_order_with_reason(UUID, UUID, TEXT) CASCADE;

-- =====================================================
-- FUNCTION: Refund Points Redeemed
-- =====================================================
-- This function refunds points that were redeemed for an order
CREATE OR REPLACE FUNCTION refund_redeemed_points(
    p_user_id UUID,
    p_cafe_id UUID,
    p_order_id UUID,
    p_points_to_refund INTEGER,
    p_order_number TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Validate input
    IF p_points_to_refund <= 0 THEN
        RETURN FALSE; -- No points to refund
    END IF;
    
    -- Create refund transaction (positive points_change to add points back)
    INSERT INTO public.cafe_loyalty_transactions (
        user_id,
        cafe_id,
        order_id,
        points_change,
        transaction_type,
        description
    ) VALUES (
        p_user_id,
        p_cafe_id,
        p_order_id,
        p_points_to_refund, -- Positive value to add points back
        'refund',
        'Refunded ' || p_points_to_refund || ' points for cancelled order #' || p_order_number
    );
    
    -- Update cafe_loyalty_points balance (add points back)
    INSERT INTO public.cafe_loyalty_points (
        user_id,
        cafe_id,
        points,
        total_spent
    ) VALUES (
        p_user_id,
        p_cafe_id,
        p_points_to_refund,
        0
    )
    ON CONFLICT (user_id, cafe_id) 
    DO UPDATE SET 
        points = cafe_loyalty_points.points + p_points_to_refund,
        updated_at = NOW();
    
    RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION refund_redeemed_points IS 'Refunds points that were redeemed for a cancelled order';

-- =====================================================
-- FUNCTION: Reverse Points Earned
-- =====================================================
-- This function reverses points that were earned from a completed order
CREATE OR REPLACE FUNCTION reverse_earned_points(
    p_user_id UUID,
    p_cafe_id UUID,
    p_order_id UUID,
    p_points_to_reverse INTEGER,
    p_order_number TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_balance INTEGER;
    v_points_to_deduct INTEGER;
BEGIN
    -- Validate input
    IF p_points_to_reverse <= 0 THEN
        RETURN FALSE; -- No points to reverse
    END IF;
    
    -- Get current points balance
    SELECT COALESCE(points, 0) INTO v_current_balance
    FROM public.cafe_loyalty_points
    WHERE user_id = p_user_id AND cafe_id = p_cafe_id;
    
    -- Only deduct what's available (can't go negative)
    v_points_to_deduct := LEAST(p_points_to_reverse, v_current_balance);
    
    IF v_points_to_deduct > 0 THEN
        -- Create reversal transaction (negative points_change to deduct points)
        INSERT INTO public.cafe_loyalty_transactions (
            user_id,
            cafe_id,
            order_id,
            points_change,
            transaction_type,
            description
        ) VALUES (
            p_user_id,
            p_cafe_id,
            p_order_id,
            -v_points_to_deduct, -- Negative value to deduct points
            'refund',
            'Reversed ' || v_points_to_deduct || ' points from cancelled order #' || p_order_number || 
            CASE 
                WHEN v_points_to_deduct < p_points_to_reverse 
                THEN ' (partial: only ' || v_points_to_deduct || ' available)'
                ELSE ''
            END
        );
        
        -- Update cafe_loyalty_points balance (deduct points)
        UPDATE public.cafe_loyalty_points
        SET 
            points = points - v_points_to_deduct,
            updated_at = NOW()
        WHERE user_id = p_user_id AND cafe_id = p_cafe_id;
        
        -- If we couldn't deduct all points, log a warning
        IF v_points_to_deduct < p_points_to_reverse THEN
            RAISE WARNING 'Could not reverse all points. Requested: %, Deducted: %, Available: %', 
                p_points_to_reverse, v_points_to_deduct, v_current_balance;
        END IF;
    END IF;
    
    RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION reverse_earned_points IS 'Reverses points that were earned from a cancelled order (only if order was completed)';

-- =====================================================
-- MAIN FUNCTION: Cancel Order with Points Handling
-- =====================================================
CREATE OR REPLACE FUNCTION public.cancel_order_with_reason(
    p_order_id UUID,
    p_cancelled_by UUID,
    p_cancellation_reason TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_order_status TEXT;
    v_payment_status TEXT;
    v_payment_method TEXT;
    v_user_id UUID;
    v_cafe_id UUID;
    v_order_number TEXT;
    v_points_redeemed INTEGER;
    v_points_earned INTEGER;
    v_was_completed BOOLEAN := FALSE;
    v_needs_refund_approval BOOLEAN := FALSE;
    v_points_refunded BOOLEAN := FALSE;
    v_points_reversed BOOLEAN := FALSE;
    v_result JSONB;
BEGIN
    -- Get current order details
    SELECT 
        status, 
        payment_status, 
        payment_method,
        user_id,
        cafe_id,
        order_number,
        COALESCE(points_redeemed, 0),
        COALESCE(points_earned, 0)
    INTO 
        v_order_status,
        v_payment_status,
        v_payment_method,
        v_user_id,
        v_cafe_id,
        v_order_number,
        v_points_redeemed,
        v_points_earned
    FROM public.orders 
    WHERE id = p_order_id;
    
    -- Check if order exists
    IF v_order_status IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Order not found'
        );
    END IF;
    
    -- Check if order can be cancelled
    IF v_order_status IN ('cancelled') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Order is already cancelled'
        );
    END IF;
    
    -- Check if order was completed (to determine if we need to reverse earned points)
    IF v_order_status = 'completed' THEN
        v_was_completed := TRUE;
    END IF;
    
    -- Special handling for on_the_way orders - can be cancelled but with restrictions
    IF v_order_status = 'on_the_way' THEN
        -- Allow cancellation but may need special handling
        -- (You can modify this logic based on your business rules)
    END IF;
    
    -- Check if this is a customer cancellation that needs refund approval
    -- Customer cancellations need approval if:
    -- 1. Cancelled by the order owner (customer)
    -- 2. Payment was made online (razorpay/phonepe)
    -- 3. Payment status is 'paid'
    IF p_cancelled_by = v_user_id 
       AND v_payment_method IN ('razorpay', 'phonepe')
       AND v_payment_status = 'paid' THEN
        v_needs_refund_approval := TRUE;
    END IF;
    
    -- =====================================================
    -- HANDLE POINTS REFUND/REVERSAL
    -- =====================================================
    
    -- Case 1: Refund points_redeemed (user used points, order cancelled)
    -- Always refund redeemed points regardless of order status
    IF v_points_redeemed > 0 THEN
        BEGIN
            PERFORM refund_redeemed_points(
                v_user_id,
                v_cafe_id,
                p_order_id,
                v_points_redeemed,
                v_order_number
            );
            v_points_refunded := TRUE;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Failed to refund points_redeemed for order %: %', p_order_id, SQLERRM;
            -- Continue with cancellation even if points refund fails
        END;
    END IF;
    
    -- Case 2: Reverse points_earned (order was completed, then cancelled)
    -- Only reverse if order was completed (points were actually awarded)
    IF v_was_completed AND v_points_earned > 0 THEN
        BEGIN
            PERFORM reverse_earned_points(
                v_user_id,
                v_cafe_id,
                p_order_id,
                v_points_earned,
                v_order_number
            );
            v_points_reversed := TRUE;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Failed to reverse points_earned for order %: %', p_order_id, SQLERRM;
            -- Continue with cancellation even if points reversal fails
        END;
    END IF;
    
    -- =====================================================
    -- UPDATE ORDER STATUS
    -- =====================================================
    
    UPDATE public.orders 
    SET 
        status = 'cancelled',
        cancelled_at = now(),
        cancellation_reason = p_cancellation_reason,
        cancelled_by = p_cancelled_by,
        status_updated_at = now(),
        refund_approval_status = CASE 
            WHEN v_needs_refund_approval THEN 'pending'
            ELSE NULL
        END
    WHERE id = p_order_id;
    
    -- =====================================================
    -- CREATE NOTIFICATION
    -- =====================================================
    
    INSERT INTO public.order_notifications (
        order_id,
        cafe_id,
        user_id,
        notification_type,
        message
    )
    SELECT 
        o.id,
        o.cafe_id,
        o.user_id,
        'order_cancelled',
        'Order #' || o.order_number || ' has been cancelled.' || 
        CASE 
            WHEN p_cancellation_reason IS NOT NULL 
            THEN ' Reason: ' || p_cancellation_reason 
            ELSE '' 
        END ||
        CASE 
            WHEN v_needs_refund_approval 
            THEN ' Refund requires super admin approval.'
            ELSE ''
        END ||
        CASE 
            WHEN v_points_refunded 
            THEN ' ' || v_points_redeemed || ' points have been refunded.'
            ELSE ''
        END ||
        CASE 
            WHEN v_points_reversed 
            THEN ' ' || v_points_earned || ' points earned from this order have been reversed.'
            ELSE ''
        END
    FROM public.orders o
    WHERE o.id = p_order_id;
    
    -- =====================================================
    -- RETURN RESULT
    -- =====================================================
    
    RETURN jsonb_build_object(
        'success', true,
        'message', CASE 
            WHEN v_needs_refund_approval 
            THEN 'Order cancelled. Refund requires super admin approval.'
            ELSE 'Order cancelled successfully'
        END,
        'needs_refund_approval', v_needs_refund_approval,
        'points_refunded', v_points_refunded,
        'points_redeemed_refunded', CASE WHEN v_points_refunded THEN v_points_redeemed ELSE 0 END,
        'points_reversed', v_points_reversed,
        'points_earned_reversed', CASE WHEN v_points_reversed THEN v_points_earned ELSE 0 END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.cancel_order_with_reason(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION refund_redeemed_points(UUID, UUID, UUID, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION reverse_earned_points(UUID, UUID, UUID, INTEGER, TEXT) TO authenticated;

-- Add comments
COMMENT ON FUNCTION public.cancel_order_with_reason IS 
'Cancels an order and handles points refunds/reversals. Refunds points_redeemed and reverses points_earned if order was completed.';

COMMENT ON FUNCTION refund_redeemed_points IS 
'Refunds points that were redeemed for a cancelled order - adds points back to user balance';

COMMENT ON FUNCTION reverse_earned_points IS 
'Reverses points that were earned from a completed order that is now cancelled - deducts points from user balance';

-- =====================================================
-- TEST QUERIES (Optional - for verification)
-- =====================================================

-- Query to check cancelled orders with points handling
-- SELECT 
--     o.order_number,
--     o.status,
--     o.points_redeemed,
--     o.points_earned,
--     o.cancelled_at,
--     (
--         SELECT COUNT(*) 
--         FROM public.cafe_loyalty_transactions clt 
--         WHERE clt.order_id = o.id 
--         AND clt.transaction_type = 'refund'
--     ) as refund_transactions
-- FROM public.orders o
-- WHERE o.status = 'cancelled'
--     AND (o.points_redeemed > 0 OR o.points_earned > 0)
-- ORDER BY o.cancelled_at DESC
-- LIMIT 20;

