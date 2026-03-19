-- Add refund approval status for customer cancellations
-- When a customer cancels a paid order, it requires super admin approval before refund

-- Add column to track refund approval status
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS refund_approval_status TEXT DEFAULT NULL;

-- Add comment
COMMENT ON COLUMN public.orders.refund_approval_status IS 
'Status of refund approval for customer cancellations: NULL = no refund needed, pending = awaiting super admin approval, approved = approved for refund, rejected = refund rejected';

-- Drop existing function first (if it exists) to allow return type change
-- Use CASCADE to drop any dependent objects (like policies or triggers)
DROP FUNCTION IF EXISTS public.cancel_order_with_reason(UUID, UUID, TEXT) CASCADE;

-- Create cancel_order_with_reason function to handle customer cancellations with refund approval
CREATE FUNCTION public.cancel_order_with_reason(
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
    v_result JSONB;
    v_needs_refund_approval BOOLEAN := FALSE;
BEGIN
    -- Get current order details
    SELECT 
        status, 
        payment_status, 
        payment_method,
        user_id
    INTO 
        v_order_status,
        v_payment_status,
        v_payment_method,
        v_user_id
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
    IF v_order_status IN ('completed', 'cancelled', 'on_the_way') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', CASE 
                WHEN v_order_status = 'completed' THEN 'Cannot cancel completed orders'
                WHEN v_order_status = 'cancelled' THEN 'Order is already cancelled'
                WHEN v_order_status = 'on_the_way' THEN 'Cannot cancel orders that are out for delivery'
                ELSE 'Order cannot be cancelled in current status'
            END
        );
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
    
    -- Update order status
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
    
    -- Create notification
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
        END
    FROM public.orders o
    WHERE o.id = p_order_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', CASE 
            WHEN v_needs_refund_approval 
            THEN 'Order cancelled. Refund requires super admin approval.'
            ELSE 'Order cancelled successfully'
        END,
        'needs_refund_approval', v_needs_refund_approval
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function for super admin to approve/reject refunds
CREATE OR REPLACE FUNCTION public.approve_customer_refund(
    p_order_id UUID,
    p_approved BOOLEAN,
    p_admin_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_order_status TEXT;
    v_refund_approval_status TEXT;
    v_payment_status TEXT;
    v_payment_method TEXT;
    v_result JSONB;
BEGIN
    -- Get order details
    SELECT 
        status,
        refund_approval_status,
        payment_status,
        payment_method
    INTO 
        v_order_status,
        v_refund_approval_status,
        v_payment_status,
        v_payment_method
    FROM public.orders
    WHERE id = p_order_id;
    
    -- Check if order exists
    IF v_order_status IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Order not found'
        );
    END IF;
    
    -- Check if order is cancelled and needs refund approval
    IF v_order_status != 'cancelled' OR v_refund_approval_status != 'pending' THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'This order does not require refund approval'
        );
    END IF;
    
    -- Update refund approval status
    UPDATE public.orders
    SET 
        refund_approval_status = CASE 
            WHEN p_approved THEN 'approved'
            ELSE 'rejected'
        END
    WHERE id = p_order_id;
    
    -- Create notification for customer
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
        'refund_decision',
        'Your refund request for Order #' || o.order_number || ' has been ' || 
        CASE WHEN p_approved THEN 'approved' ELSE 'rejected' END || '.' ||
        CASE 
            WHEN p_admin_notes IS NOT NULL 
            THEN ' Note: ' || p_admin_notes 
            ELSE '' 
        END
    FROM public.orders o
    WHERE o.id = p_order_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', CASE 
            WHEN p_approved 
            THEN 'Refund approved. You can now process the refund.'
            ELSE 'Refund request rejected.'
        END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.approve_customer_refund(UUID, BOOLEAN, TEXT) TO authenticated;

-- Add comment
COMMENT ON FUNCTION public.approve_customer_refund IS 
'Super admin function to approve or reject refund requests for customer-cancelled orders';

