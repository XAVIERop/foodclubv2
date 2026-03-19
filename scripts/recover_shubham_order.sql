-- Recovery script for Shubham's Kitchen Curry order
-- Payment ID: pay_SAc33W3BylEkdY
-- Razorpay Order ID: order_SAc2eC1yBxOqbl
-- Amount: ₹500.00 (₹480.00 after ₹20 refund)
-- Customer: Shubham Poddar (+91 9172 504362)
-- Cafe: The Kitchen & Curry (1fb8898a-8466-4ee5-83ff-af5fa3fb3f70)

-- Step 1: First, find the payment transaction and get user_id
DO $$
DECLARE
  v_transaction_id UUID;
  v_user_id UUID;
  v_amount DECIMAL(10,2) := 500.00; -- Original amount, adjust if needed
  v_cafe_id UUID := '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70';
  v_customer_name TEXT := 'Shubham Poddar';
  v_customer_phone TEXT := '9172504362'; -- Remove +91 and spaces
  v_customer_email TEXT := 'shubham.2503120035@muj.manipal.edu';
  v_order_items JSONB := '[]'::jsonb; -- TODO: Get from customer
  v_delivery_block TEXT := 'B1'; -- TODO: Get from customer
  v_order_type TEXT := 'delivery'; -- TODO: Get from customer
  v_order_number TEXT;
  v_new_order_id UUID;
BEGIN
  -- Find the payment transaction
  SELECT pt.id, pt.user_id
  INTO v_transaction_id, v_user_id
  FROM payment_transactions pt
  WHERE pt.gateway_transaction_id = 'pay_SAc33W3BylEkdY'
     OR pt.gateway_order_id = 'order_SAc2eC1yBxOqbl';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment transaction not found. Please check the payment ID.';
  END IF;
  
  RAISE NOTICE '✅ Found payment transaction:';
  RAISE NOTICE '  Transaction ID: %', v_transaction_id;
  RAISE NOTICE '  User ID: %', v_user_id;
  RAISE NOTICE '  Amount: ₹%', v_amount;
  RAISE NOTICE '  Customer: % (Phone: %)', v_customer_name, v_customer_phone;
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  ACTION REQUIRED:';
  RAISE NOTICE '  1. Contact customer to get order items';
  RAISE NOTICE '  2. Get delivery details (block, address, order type)';
  RAISE NOTICE '  3. Update v_order_items, v_delivery_block, v_order_type below';
  RAISE NOTICE '  4. Uncomment the order creation code and run';
  RAISE NOTICE '';
  RAISE NOTICE 'Example order_items format:';
  RAISE NOTICE '[{"menu_item_id": "uuid-here", "quantity": 2, "price": 150.00, "customizations": []}]';
  RAISE NOTICE '';
  
  -- Uncomment and update below once you have order details
  /*
  -- Create the order
  SELECT order_number INTO v_order_number
  FROM create_order_with_items(
    p_user_id := v_user_id,
    p_cafe_id := v_cafe_id,
    p_order_number := NULL, -- Auto-generate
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
  SELECT id INTO v_new_order_id
  FROM orders
  WHERE order_number = v_order_number;
  
  -- Link payment transaction to the new order
  UPDATE payment_transactions
  SET order_id = v_new_order_id
  WHERE id = v_transaction_id;
  
  -- Update order payment status
  UPDATE orders
  SET payment_status = 'paid',
      payment_method = 'razorpay'
  WHERE id = v_new_order_id;
  
  RAISE NOTICE '✅ Order recovered successfully!';
  RAISE NOTICE '  New Order ID: %', v_new_order_id;
  RAISE NOTICE '  Order Number: %', v_order_number;
  */
  
END $$;

