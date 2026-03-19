-- Update create_order_with_items function to accept commission and distance parameters
-- This allows tracking commission (10% from off-campus cafes) and delivery distance

-- First, drop the existing function to allow parameter changes
DO $$ 
DECLARE
  func_record RECORD;
BEGIN
  -- Find all functions named create_order_with_items
  FOR func_record IN 
    SELECT p.oid, p.proname, pg_get_function_identity_arguments(p.oid) as args
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'create_order_with_items'
  LOOP
    EXECUTE 'DROP FUNCTION IF EXISTS public.create_order_with_items(' || func_record.args || ') CASCADE';
  END LOOP;
END $$;

-- Recreate the function with commission and distance parameters
CREATE OR REPLACE FUNCTION create_order_with_items(
  -- Required parameters (no defaults)
  p_user_id UUID,
  p_cafe_id UUID,
  p_total_amount NUMERIC,
  p_delivery_block TEXT,
  p_order_items JSONB,
  
  -- Optional parameters (all have defaults, must come after required ones)
  p_order_type TEXT DEFAULT 'delivery',
  p_table_number TEXT DEFAULT NULL,
  p_delivery_address TEXT DEFAULT NULL,
  p_delivery_latitude NUMERIC DEFAULT NULL,
  p_delivery_longitude NUMERIC DEFAULT NULL,
  p_delivery_notes TEXT DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_phone_number TEXT DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'cod',
  p_points_earned INTEGER DEFAULT 0,
  p_referral_code_used TEXT DEFAULT NULL,
  p_discount_amount NUMERIC DEFAULT 0,
  p_team_member_credit NUMERIC DEFAULT 0,
  p_estimated_delivery TIMESTAMPTZ DEFAULT NULL,
  p_order_number TEXT DEFAULT NULL, -- Made optional, will be generated if not provided
  p_commission_amount NUMERIC DEFAULT 0, -- Commission (10% for off-campus cafes)
  p_delivery_distance_km NUMERIC DEFAULT NULL -- Distance in km from cafe to delivery location
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with function owner's privileges
AS $$
DECLARE
  v_order_id UUID;
  v_item JSONB;
  v_items_inserted INTEGER := 0;
  v_payment_status TEXT;
  v_order_number TEXT; -- Internal variable for order number
  v_cafe_prefix TEXT; -- For counter sync
  v_actual_max INTEGER; -- For counter sync
BEGIN
  -- Validate inputs
  IF p_cafe_id IS NULL THEN
    RAISE EXCEPTION 'cafe_id is required';
  END IF;
  
  IF p_total_amount IS NULL OR p_total_amount <= 0 THEN
    RAISE EXCEPTION 'total_amount must be greater than 0';
  END IF;
  
  IF p_order_items IS NULL OR jsonb_array_length(p_order_items) = 0 THEN
    RAISE EXCEPTION 'order_items cannot be empty';
  END IF;
  
  -- Validate delivery_block is provided (required field)
  IF p_delivery_block IS NULL OR p_delivery_block = '' THEN
    RAISE EXCEPTION 'delivery_block is required';
  END IF;
  
  -- Set default estimated_delivery if not provided
  IF p_estimated_delivery IS NULL THEN
    p_estimated_delivery := NOW() + INTERVAL '30 minutes';
  END IF;
  
  -- Generate order number if not provided
  -- This happens atomically within the same transaction, preventing race conditions
  IF p_order_number IS NULL OR p_order_number = '' THEN
    v_order_number := public.generate_daily_order_number(p_cafe_id);
    RAISE NOTICE 'Generated order number: %', v_order_number;
  ELSE
    -- Validate that provided order number doesn't already exist
    IF EXISTS (SELECT 1 FROM public.orders WHERE order_number = p_order_number) THEN
      RAISE EXCEPTION 'Order number % already exists. Please try again.', p_order_number;
    END IF;
    v_order_number := p_order_number;
    RAISE NOTICE 'Using provided order number: %', v_order_number;
  END IF;
  
  -- Determine payment_status based on payment_method
  -- Razorpay and PhonePe orders start as 'pending' - payment must be confirmed before processing
  -- COD orders are 'paid' since payment happens on delivery
  IF p_payment_method IN ('razorpay', 'phonepe') THEN
    v_payment_status := 'pending';
  ELSE
    -- For COD and other methods, payment is considered 'paid' (or will be paid on delivery)
    v_payment_status := 'paid';
  END IF;
  
  -- Insert order in a transaction
  -- Note: If order_number already exists, the unique constraint will catch it
  -- and the exception handler will retry with a new number
  INSERT INTO orders (
    user_id,
    cafe_id,
    order_number,
    order_type,
    total_amount,
    delivery_block,
    table_number,
    delivery_address,
    delivery_latitude,
    delivery_longitude,
    delivery_notes,
    customer_name,
    phone_number,
    payment_method,
    payment_status, -- Set based on payment method
    points_earned,
    referral_code_used,
    discount_amount,
    team_member_credit,
    status,
    estimated_delivery,
    commission_amount, -- New: Commission tracking
    delivery_distance_km, -- New: Distance tracking
    created_at,
    updated_at
  ) VALUES (
    p_user_id,
    p_cafe_id,
    v_order_number, -- Use generated or provided order number
    p_order_type,
    p_total_amount,
    p_delivery_block::block_type, -- Cast TEXT to block_type enum
    p_table_number,
    p_delivery_address,
    p_delivery_latitude,
    p_delivery_longitude,
    p_delivery_notes,
    p_customer_name,
    p_phone_number,
    p_payment_method,
    v_payment_status, -- Use calculated payment_status
    p_points_earned,
    p_referral_code_used,
    p_discount_amount,
    p_team_member_credit,
    'received',
    p_estimated_delivery,
    COALESCE(p_commission_amount, 0), -- Commission (default 0)
    p_delivery_distance_km, -- Distance (can be NULL)
    NOW(),
    NOW()
  )
  RETURNING id INTO v_order_id;
  
  -- Validate order was created
  IF v_order_id IS NULL THEN
    RAISE EXCEPTION 'Failed to create order';
  END IF;
  
  -- Insert order items in the same transaction
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
  LOOP
    INSERT INTO order_items (
      order_id,
      menu_item_id,
      quantity,
      unit_price,
      total_price,
      special_instructions
    ) VALUES (
      v_order_id,
      (v_item->>'menu_item_id')::UUID,
      (v_item->>'quantity')::INTEGER,
      (v_item->>'unit_price')::NUMERIC,
      (v_item->>'total_price')::NUMERIC,
      NULLIF(v_item->>'special_instructions', '')
    );
    v_items_inserted := v_items_inserted + 1;
  END LOOP;
  
  -- Return success response with order details
  RETURN json_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'items_inserted', v_items_inserted,
    'payment_status', v_payment_status
  );
  
EXCEPTION
  WHEN unique_violation THEN
    -- If order_number conflict occurs, try generating a new one
    RAISE NOTICE 'Order number conflict detected, generating new number...';
    
    -- Generate a new order number
    v_order_number := public.generate_daily_order_number(p_cafe_id);
    
    -- Retry the INSERT with the new order number
    BEGIN
      INSERT INTO orders (
        user_id,
        cafe_id,
        order_number,
        order_type,
        total_amount,
        delivery_block,
        table_number,
        delivery_address,
        delivery_latitude,
        delivery_longitude,
        delivery_notes,
        customer_name,
        phone_number,
        payment_method,
        payment_status,
        points_earned,
        referral_code_used,
        discount_amount,
        team_member_credit,
        status,
        estimated_delivery,
        commission_amount,
        delivery_distance_km,
        created_at,
        updated_at
      ) VALUES (
        p_user_id,
        p_cafe_id,
        v_order_number,
        p_order_type,
        p_total_amount,
        p_delivery_block::block_type,
        p_table_number,
        p_delivery_address,
        p_delivery_latitude,
        p_delivery_longitude,
        p_delivery_notes,
        p_customer_name,
        p_phone_number,
        p_payment_method,
        v_payment_status,
        p_points_earned,
        p_referral_code_used,
        p_discount_amount,
        p_team_member_credit,
        'received',
        p_estimated_delivery,
        COALESCE(p_commission_amount, 0),
        p_delivery_distance_km,
        NOW(),
        NOW()
      )
      RETURNING id INTO v_order_id;
      
      -- Insert order items
      FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
      LOOP
        INSERT INTO order_items (
          order_id,
          menu_item_id,
          quantity,
          unit_price,
          total_price,
          special_instructions
        ) VALUES (
          v_order_id,
          (v_item->>'menu_item_id')::UUID,
          (v_item->>'quantity')::INTEGER,
          (v_item->>'unit_price')::NUMERIC,
          (v_item->>'total_price')::NUMERIC,
          NULLIF(v_item->>'special_instructions', '')
        );
        v_items_inserted := v_items_inserted + 1;
      END LOOP;
      
      RETURN json_build_object(
        'success', true,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'items_inserted', v_items_inserted,
        'payment_status', v_payment_status,
        'note', 'Order number regenerated due to conflict'
      );
      
    EXCEPTION
      WHEN unique_violation THEN
        -- If it still fails, raise a generic error
        RAISE EXCEPTION 'Order number conflict persists. Counter may be out of sync. Please contact support.';
      WHEN OTHERS THEN
        RAISE;
    END;
    
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_order_with_items TO authenticated;
GRANT EXECUTE ON FUNCTION create_order_with_items TO anon;

-- Add comment
COMMENT ON FUNCTION create_order_with_items IS 'Creates an order and its items atomically in a single transaction. Generates order number internally if not provided, preventing race conditions. Sets payment_status to pending for Razorpay/PhonePe orders until payment is confirmed. Now includes commission_amount and delivery_distance_km tracking.';


