-- Create payment transaction and order for Shubham's Kitchen Curry order
-- This is needed when payment succeeded in Razorpay but transaction was never created in our DB
-- Payment ID: pay_SAc33W3BylEkdY
-- Razorpay Order ID: order_SAc2eC1yBxOqbl

-- Step 1: Find or create user profile
DO $$
DECLARE
  v_user_id UUID;
  v_transaction_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_cafe_id UUID := '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70';
  v_amount DECIMAL(10,2) := 500.00; -- Original amount
  v_customer_phone TEXT := '9172504362';
  v_customer_email TEXT := 'shubham.2503120035@muj.manipal.edu';
  v_customer_name TEXT := 'Shubham Poddar';
  v_order_items JSONB := '[]'::jsonb; -- TODO: Update with actual items
  v_delivery_block TEXT := 'B1'; -- TODO: Get from customer
  v_order_type TEXT := 'delivery'; -- TODO: Get from customer
BEGIN
  -- Find user by phone or email
  SELECT id INTO v_user_id
  FROM profiles
  WHERE phone = v_customer_phone
     OR email = v_customer_email
  LIMIT 1;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found. Please create user profile first or update phone/email.';
  END IF;
  
  RAISE NOTICE 'Found user: % (ID: %)', v_customer_name, v_user_id;
  
  -- Check if payment transaction already exists
  SELECT id INTO v_transaction_id
  FROM payment_transactions
  WHERE gateway_transaction_id = 'pay_SAc33W3BylEkdY'
     OR gateway_order_id = 'order_SAc2eC1yBxOqbl';
  
  IF v_transaction_id IS NOT NULL THEN
    RAISE NOTICE 'Payment transaction already exists: %', v_transaction_id;
  ELSE
    RAISE NOTICE 'Payment transaction not found. Will create it after order is created.';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  ACTION REQUIRED:';
  RAISE NOTICE '  1. Get order items from customer';
  RAISE NOTICE '  2. Update v_order_items, v_delivery_block, v_order_type below';
  RAISE NOTICE '  3. Uncomment the order creation code';
  RAISE NOTICE '';
  
  -- Uncomment below once you have order details
  /*
  -- Create the order first
  SELECT order_number INTO v_order_number
  FROM create_order_with_items(
    p_user_id := v_user_id,
    p_cafe_id := v_cafe_id,
    p_order_number := NULL,
    p_total_amount := v_amount,
    p_delivery_block := v_delivery_block,
    p_order_items := v_order_items,
    p_order_type := v_order_type,
    p_table_number := NULL,
    p_delivery_address := NULL,
    p_delivery_latitude := NULL,
    p_delivery_longitude := NULL,
    p_delivery_notes := NULL,
    p_customer_name := v_customer_name,
    p_phone_number := v_customer_phone,
    p_payment_method := 'razorpay',
    p_points_earned := 0,
    p_referral_code_used := NULL,
    p_discount_amount := 0,
    p_team_member_credit := 0,
    p_estimated_delivery := NOW() + INTERVAL '30 minutes'
  );
  
  -- Get the created order ID
  SELECT id INTO v_order_id
  FROM orders
  WHERE order_number = v_order_number;
  
  -- Create payment transaction if it doesn't exist
  IF v_transaction_id IS NULL THEN
    INSERT INTO payment_transactions (
      order_id,
      user_id,
      amount,
      currency,
      payment_method,
      gateway,
      gateway_order_id,
      gateway_transaction_id,
      status,
      paid_at,
      gateway_response,
      created_at
    ) VALUES (
      v_order_id,
      v_user_id,
      v_amount,
      'INR',
      'razorpay',
      'razorpay',
      'order_SAc2eC1yBxOqbl',
      'pay_SAc33W3BylEkdY',
      'success',
      '2026-02-01 01:40:00'::timestamptz, -- From Razorpay dashboard
      jsonb_build_object(
        'razorpay_order_id', 'order_SAc2eC1yBxOqbl',
        'razorpay_payment_id', 'pay_SAc33W3BylEkdY',
        'cafeName', 'The Kitchen & Curry',
        'notes', jsonb_build_object(
          'customerName', v_customer_name,
          'customerPhone', v_customer_phone,
          'customerEmail', v_customer_email,
          'orderId', v_order_id::text
        )
      ),
      '2026-02-01 01:40:00'::timestamptz
    )
    RETURNING id INTO v_transaction_id;
    
    RAISE NOTICE 'Created payment transaction: %', v_transaction_id;
  END IF;
  
  -- Update order payment status
  UPDATE orders
  SET payment_status = 'paid',
      payment_method = 'razorpay'
  WHERE id = v_order_id;
  
  RAISE NOTICE '✅ Order and payment transaction created successfully!';
  RAISE NOTICE '  Order ID: %', v_order_id;
  RAISE NOTICE '  Order Number: %', v_order_number;
  RAISE NOTICE '  Transaction ID: %', v_transaction_id;
  */
  
END $$;









