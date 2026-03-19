-- Recovery script specifically for The Kitchen & Curry missing order
-- Cafe ID: 1fb8898a-8466-4ee5-83ff-af5fa3fb3f70

-- Step 1: Find the orphaned payment transaction
-- Run this first to get the transaction details
SELECT 
  pt.id as transaction_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.created_at as payment_created_at,
  pt.paid_at,
  pt.gateway_response->'notes'->>'customerName' as customer_name,
  pt.gateway_response->'notes'->>'customerPhone' as customer_phone,
  pt.gateway_response->'notes'->>'customerEmail' as customer_email,
  p.full_name as user_name,
  p.phone as user_phone,
  p.email as user_email
FROM payment_transactions pt
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND (
    pt.gateway_response->>'cafeName' ILIKE '%kitchen%curry%'
    OR pt.gateway_response->'notes'->>'cafeName' ILIKE '%kitchen%curry%'
  )
  AND pt.created_at >= NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.id = pt.order_id
  )
ORDER BY pt.created_at DESC
LIMIT 1;

-- Step 2: Once you have the transaction_id, update the variables below and run
-- You'll need to manually get the order items from the customer or logs

DO $$
DECLARE
  v_transaction_id UUID := 'TRANSACTION_ID_FROM_STEP_1'; -- Replace this
  v_cafe_id UUID := '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70'; -- The Kitchen & Curry
  v_user_id UUID;
  v_amount DECIMAL(10,2);
  v_customer_name TEXT;
  v_customer_phone TEXT;
  v_customer_email TEXT;
  v_razorpay_order_id TEXT;
  v_razorpay_payment_id TEXT;
  v_order_number TEXT;
  v_new_order_id UUID;
  v_order_items JSONB := '[]'::jsonb; -- TODO: Replace with actual order items
  v_delivery_block TEXT := 'B1'; -- TODO: Get from customer or set default
  v_order_type TEXT := 'delivery'; -- TODO: Get from customer (delivery/dine_in/takeaway)
  v_delivery_address TEXT := NULL; -- TODO: For off-campus orders
BEGIN
  -- Get payment transaction details
  SELECT 
    pt.user_id,
    pt.amount,
    pt.gateway_order_id,
    pt.gateway_transaction_id,
    COALESCE(
      pt.gateway_response->'notes'->>'customerName',
      p.full_name
    ) as customer_name,
    COALESCE(
      pt.gateway_response->'notes'->>'customerPhone',
      p.phone
    ) as customer_phone,
    COALESCE(
      pt.gateway_response->'notes'->>'customerEmail',
      p.email
    ) as customer_email
  INTO 
    v_user_id,
    v_amount,
    v_razorpay_order_id,
    v_razorpay_payment_id,
    v_customer_name,
    v_customer_phone,
    v_customer_email
  FROM payment_transactions pt
  LEFT JOIN profiles p ON p.id = pt.user_id
  WHERE pt.id = v_transaction_id
    AND pt.gateway = 'razorpay'
    AND pt.status = 'success';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment transaction not found or not successful';
  END IF;
  
  RAISE NOTICE 'Found payment:';
  RAISE NOTICE '  Transaction ID: %', v_transaction_id;
  RAISE NOTICE '  User ID: %', v_user_id;
  RAISE NOTICE '  Amount: ₹%', v_amount;
  RAISE NOTICE '  Customer: % (%%)', v_customer_name, v_customer_phone;
  RAISE NOTICE '  Razorpay Order ID: %', v_razorpay_order_id;
  RAISE NOTICE '  Razorpay Payment ID: %', v_razorpay_payment_id;
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  BEFORE PROCEEDING:';
  RAISE NOTICE '  1. Get order items from customer or logs';
  RAISE NOTICE '  2. Update v_order_items variable with actual items';
  RAISE NOTICE '  3. Update v_delivery_block if needed';
  RAISE NOTICE '  4. Update v_order_type if needed (delivery/dine_in/takeaway)';
  RAISE NOTICE '';
  RAISE NOTICE 'Example order_items format:';
  RAISE NOTICE '[{"menu_item_id": "uuid-here", "quantity": 2, "price": 150.00}]';
  RAISE NOTICE '';
  
  -- Uncomment below once you have the order items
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
    p_table_number := NULL, -- Only for dine_in
    p_delivery_address := v_delivery_address,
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
  
  -- Update order payment status (should already be 'paid' but ensure it)
  UPDATE orders
  SET payment_status = 'paid',
      payment_method = 'razorpay'
  WHERE id = v_new_order_id;
  
  RAISE NOTICE '✅ Order recovered successfully!';
  RAISE NOTICE '  New Order ID: %', v_new_order_id;
  RAISE NOTICE '  Order Number: %', v_order_number;
  */
  
END $$;









