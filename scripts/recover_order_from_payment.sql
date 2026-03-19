-- Recovery script to create order from orphaned Razorpay payment
-- This should be run manually after identifying the specific payment transaction
-- 
-- Usage:
-- 1. First run find_orphaned_razorpay_payments.sql to find the transaction
-- 2. Get the transaction_id, user_id, amount, and gateway_response
-- 3. Update the variables below and run this script
--
-- NOTE: This script requires manual intervention to get order details
-- since they're not stored in the payment transaction

-- Example: Recover order for a specific payment transaction
-- Replace these variables with actual values from the orphaned payment

DO $$
DECLARE
  v_transaction_id UUID := 'TRANSACTION_ID_HERE'; -- Get from find_orphaned_razorpay_payments.sql
  v_user_id UUID; -- Get from payment_transactions.user_id
  v_cafe_id UUID; -- Need to identify from cafe name or metadata
  v_amount DECIMAL(10,2);
  v_razorpay_order_id TEXT;
  v_razorpay_payment_id TEXT;
  v_order_data RECORD;
  v_new_order_id UUID;
  v_order_number TEXT;
BEGIN
  -- Get payment transaction details
  SELECT 
    pt.user_id,
    pt.amount,
    pt.gateway_order_id,
    pt.gateway_transaction_id,
    pt.gateway_response
  INTO v_order_data
  FROM payment_transactions pt
  WHERE pt.id = v_transaction_id
    AND pt.gateway = 'razorpay'
    AND pt.status = 'success';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment transaction not found or not successful';
  END IF;
  
  v_user_id := v_order_data.user_id;
  v_amount := v_order_data.amount;
  v_razorpay_order_id := v_order_data.gateway_order_id;
  v_razorpay_payment_id := v_order_data.gateway_transaction_id;
  
  -- TODO: You need to manually determine:
  -- 1. cafe_id (from cafe name in gateway_response or by asking customer)
  -- 2. order_items (what items were ordered - not stored in payment)
  -- 3. delivery details (address, block, etc.)
  -- 4. customer details (name, phone - might be in gateway_response)
  
  RAISE NOTICE 'Payment found:';
  RAISE NOTICE '  User ID: %', v_user_id;
  RAISE NOTICE '  Amount: ₹%', v_amount;
  RAISE NOTICE '  Razorpay Order ID: %', v_razorpay_order_id;
  RAISE NOTICE '  Razorpay Payment ID: %', v_razorpay_payment_id;
  RAISE NOTICE '';
  RAISE NOTICE 'To complete recovery, you need:';
  RAISE NOTICE '  1. Cafe ID (check gateway_response for cafeName)';
  RAISE NOTICE '  2. Order items (ask customer or check if stored elsewhere)';
  RAISE NOTICE '  3. Delivery details (block, address, etc.)';
  RAISE NOTICE '  4. Customer name and phone (check gateway_response)';
  RAISE NOTICE '';
  RAISE NOTICE 'Gateway Response: %', v_order_data.gateway_response::text;
  
  -- Once you have all details, you can create the order using create_order_with_items RPC
  -- Example (uncomment and fill in):
  /*
  SELECT order_number INTO v_order_number
  FROM create_order_with_items(
    p_user_id := v_user_id,
    p_cafe_id := v_cafe_id, -- SET THIS
    p_order_number := NULL, -- Auto-generate
    p_total_amount := v_amount,
    p_delivery_block := 'BLOCK_HERE', -- SET THIS
    p_order_items := '[]'::jsonb, -- SET THIS with actual items
    p_order_type := 'delivery', -- SET THIS
    p_table_number := NULL,
    p_delivery_address := NULL, -- SET THIS if needed
    p_delivery_latitude := NULL,
    p_delivery_longitude := NULL,
    p_delivery_notes := NULL,
    p_customer_name := 'NAME_HERE', -- SET THIS
    p_phone_number := 'PHONE_HERE', -- SET THIS
    p_payment_method := 'razorpay',
    p_points_earned := 0,
    p_referral_code_used := NULL,
    p_discount_amount := 0,
    p_team_member_credit := 0,
    p_estimated_delivery := NOW() + INTERVAL '30 minutes'
  );
  
  -- Get the created order ID
  SELECT id INTO v_new_order_id
  FROM orders
  WHERE order_number = v_order_number;
  
  -- Update payment transaction to link to new order
  UPDATE payment_transactions
  SET order_id = v_new_order_id
  WHERE id = v_transaction_id;
  
  -- Update order payment status
  UPDATE orders
  SET payment_status = 'paid',
      payment_method = 'razorpay'
  WHERE id = v_new_order_id;
  
  RAISE NOTICE 'Order recovered successfully!';
  RAISE NOTICE '  New Order ID: %', v_new_order_id;
  RAISE NOTICE '  Order Number: %', v_order_number;
  */
  
END $$;









