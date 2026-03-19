-- Fix order number race condition by generating it atomically inside create_order_with_items
-- This prevents duplicate order numbers when multiple users place orders simultaneously
-- Also fixes duplicate prefixes for Pizza Bakers and Pizza Picasso (both were getting "PIZ")

-- Step 1: Fix cafe prefix function to handle Pizza Bakers and Pizza Picasso uniquely
CREATE OR REPLACE FUNCTION public.get_cafe_prefix(cafe_name TEXT)
RETURNS TEXT AS $$
BEGIN
  -- Convert cafe name to uppercase and extract prefix
  CASE 
    WHEN UPPER(cafe_name) LIKE '%CHATKARA%' THEN RETURN 'CHA';
    WHEN UPPER(cafe_name) LIKE '%FOOD COURT%' THEN RETURN 'FOO';
    WHEN UPPER(cafe_name) LIKE '%COOK HOUSE%' THEN RETURN 'CH';
    WHEN UPPER(cafe_name) LIKE '%MOMO%' THEN RETURN 'MOM';
    WHEN UPPER(cafe_name) LIKE '%GOBBLERS%' THEN RETURN 'GOB';
    WHEN UPPER(cafe_name) LIKE '%KRISPP%' THEN RETURN 'KRI';
    WHEN UPPER(cafe_name) LIKE '%TATA%' OR UPPER(cafe_name) LIKE '%MYBRISTO%' THEN RETURN 'TAT';
    WHEN UPPER(cafe_name) LIKE '%BANNA%' OR UPPER(cafe_name) LIKE '%CHOWKI%' THEN RETURN 'BAN';
    -- Fix: Pizza Bakers and Pizza Picasso need unique prefixes
    WHEN UPPER(cafe_name) LIKE '%PIZZA BAKERS%' OR UPPER(cafe_name) LIKE '%PIZZABAKERS%' THEN RETURN 'PBA';
    WHEN UPPER(cafe_name) LIKE '%PIZZA PICASSO%' OR UPPER(cafe_name) LIKE '%PIZZAPICASSO%' THEN RETURN 'PPI';
    ELSE 
      -- Default: Take first 3 letters of cafe name
      RETURN UPPER(SUBSTR(REPLACE(cafe_name, ' ', ''), 1, 3));
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Step 2: Create/ensure daily_order_counters table exists for atomic order number generation
CREATE TABLE IF NOT EXISTS public.daily_order_counters (
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  order_date DATE NOT NULL,
  current_counter INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  PRIMARY KEY (cafe_id, order_date)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_daily_order_counters_lookup 
ON public.daily_order_counters(cafe_id, order_date);

-- Step 3: Update generate_daily_order_number to use atomic counter table
CREATE OR REPLACE FUNCTION public.generate_daily_order_number(p_cafe_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cafe_name TEXT;
  cafe_prefix TEXT;
  today_date DATE;
  current_counter INTEGER;
  final_order_number TEXT;
  max_attempts INTEGER := 10;
  attempt INTEGER := 0;
BEGIN
  -- Get cafe name
  SELECT name INTO cafe_name 
  FROM public.cafes 
  WHERE id = p_cafe_id;
  
  IF cafe_name IS NULL THEN
    RAISE EXCEPTION 'Cafe with ID % not found', p_cafe_id;
  END IF;
  
  -- Get cafe prefix
  cafe_prefix := public.get_cafe_prefix(cafe_name);
  today_date := CURRENT_DATE;
  
  LOOP
    attempt := attempt + 1;
    
    -- Use INSERT ... ON CONFLICT to atomically get/increment counter
    -- This ensures only one transaction can increment at a time (truly atomic)
    INSERT INTO public.daily_order_counters (cafe_id, order_date, current_counter)
    VALUES (p_cafe_id, today_date, 1)
    ON CONFLICT (cafe_id, order_date) 
    DO UPDATE SET 
      current_counter = daily_order_counters.current_counter + 1,
      updated_at = now()
    RETURNING daily_order_counters.current_counter INTO current_counter;
    
    -- Generate order number with 6-digit padding
    final_order_number := cafe_prefix || LPAD(current_counter::TEXT, 6, '0');
    
    -- Verify uniqueness - if order number already exists, increment counter and try again
    -- This handles cases where counter is ahead of actual orders (e.g., failed order creation)
    IF EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.order_number = final_order_number
    ) THEN
      -- Order number exists, increment counter and try again
      UPDATE public.daily_order_counters
      SET current_counter = daily_order_counters.current_counter + 1,
          updated_at = now()
      WHERE cafe_id = p_cafe_id AND order_date = today_date
      RETURNING daily_order_counters.current_counter INTO current_counter;
      
      -- Generate new order number with incremented counter
      final_order_number := cafe_prefix || LPAD(current_counter::TEXT, 6, '0');
      
      -- Double-check this one doesn't exist either
      IF EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.order_number = final_order_number
      ) THEN
        -- Still exists, continue loop to try again
        IF attempt >= max_attempts THEN
          RAISE EXCEPTION 'Failed to generate unique order number after % attempts for cafe % (prefix: %, date: %). Counter may be out of sync.', 
            max_attempts, p_cafe_id, cafe_prefix, today_date;
        END IF;
        PERFORM pg_sleep(0.01);
        CONTINUE;
      END IF;
    END IF;
    
    -- Order number is unique, return it
    RETURN final_order_number;
  END LOOP;
END;
$$;

-- Step 4: Drop all existing versions of create_order_with_items to avoid ambiguity
-- Using a DO block to dynamically find and drop all versions
DO $$
DECLARE
  func_record RECORD;
BEGIN
  -- Find all functions named create_order_with_items
  FOR func_record IN 
    SELECT 
      p.proname as func_name,
      pg_get_function_identity_arguments(p.oid) as func_args
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'create_order_with_items'
  LOOP
    -- Drop each version found
    EXECUTE format('DROP FUNCTION IF EXISTS public.%I(%s) CASCADE', 
      func_record.func_name, 
      func_record.func_args
    );
    RAISE NOTICE 'Dropped function: %(%)', func_record.func_name, func_record.func_args;
  END LOOP;
END $$;

-- Now create the new function with p_order_number as optional parameter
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
  p_order_number TEXT DEFAULT NULL -- Made optional, will be generated if not provided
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
  
  -- Validate items were inserted
  IF v_items_inserted = 0 THEN
    -- Rollback order if no items were inserted
    DELETE FROM orders WHERE id = v_order_id;
    RAISE EXCEPTION 'No order items were inserted';
  END IF;
  
  -- Return order info
  RETURN json_build_object(
    'id', v_order_id,
    'order_number', v_order_number, -- Return the order number (generated or provided)
    'items_inserted', v_items_inserted,
    'payment_status', v_payment_status,
    'success', true
  );
  
EXCEPTION
  WHEN unique_violation THEN
    -- If we get a unique constraint violation, it means the order number already exists
    -- This can happen if:
    -- 1. Counter is out of sync with actual orders
    -- 2. A previous order creation partially succeeded
    -- Solution: Generate a new order number and try again (only once to avoid infinite loops)
    BEGIN
      -- Generate a new order number (counter will increment)
      v_order_number := public.generate_daily_order_number(p_cafe_id);
      
      -- Try inserting again with the new order number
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
      
      -- Return success with new order number
      RETURN json_build_object(
        'id', v_order_id,
        'order_number', v_order_number,
        'items_inserted', v_items_inserted,
        'payment_status', v_payment_status,
        'success', true
      );
    EXCEPTION
      WHEN unique_violation THEN
        -- If it still fails, sync counter to actual max and try one more time
        -- Get cafe prefix
        SELECT public.get_cafe_prefix(name) INTO v_cafe_prefix
        FROM public.cafes WHERE id = p_cafe_id;
        
        -- Get actual max order number for this cafe today
        SELECT COALESCE(MAX(
          CASE 
            WHEN o.order_number ~ ('^' || v_cafe_prefix || '[0-9]{6}$') THEN
              CAST(SUBSTR(o.order_number, LENGTH(v_cafe_prefix) + 1) AS INTEGER)
            ELSE 0
          END
        ), 0) INTO v_actual_max
        FROM public.orders o
        WHERE o.cafe_id = p_cafe_id 
          AND DATE(o.created_at) = CURRENT_DATE;
        
        -- Sync counter to actual max + 1
        INSERT INTO public.daily_order_counters (cafe_id, order_date, current_counter)
        VALUES (p_cafe_id, CURRENT_DATE, v_actual_max + 1)
        ON CONFLICT (cafe_id, order_date) 
        DO UPDATE SET 
          current_counter = GREATEST(daily_order_counters.current_counter, v_actual_max + 1),
          updated_at = now();
        
        -- Generate new order number after sync
        v_order_number := public.generate_daily_order_number(p_cafe_id);
        
        -- Final attempt with synced counter
        INSERT INTO orders (
          user_id, cafe_id, order_number, order_type, total_amount, delivery_block,
          table_number, delivery_address, delivery_latitude, delivery_longitude,
          delivery_notes, customer_name, phone_number, payment_method, payment_status,
          points_earned, referral_code_used, discount_amount, team_member_credit,
          status, estimated_delivery, created_at, updated_at
        ) VALUES (
          p_user_id, p_cafe_id, v_order_number, p_order_type, p_total_amount,
          p_delivery_block::block_type, p_table_number, p_delivery_address,
          p_delivery_latitude, p_delivery_longitude, p_delivery_notes,
          p_customer_name, p_phone_number, p_payment_method, v_payment_status,
          p_points_earned, p_referral_code_used, p_discount_amount,
          p_team_member_credit, 'received', p_estimated_delivery, NOW(), NOW()
        )
        RETURNING id INTO v_order_id;
        
        -- Insert order items
        v_items_inserted := 0;
        FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
        LOOP
          INSERT INTO order_items (
            order_id, menu_item_id, quantity, unit_price, total_price, special_instructions
          ) VALUES (
            v_order_id, (v_item->>'menu_item_id')::UUID, (v_item->>'quantity')::INTEGER,
            (v_item->>'unit_price')::NUMERIC, (v_item->>'total_price')::NUMERIC,
            NULLIF(v_item->>'special_instructions', '')
          );
          v_items_inserted := v_items_inserted + 1;
        END LOOP;
        
        RETURN json_build_object(
          'id', v_order_id, 'order_number', v_order_number,
          'items_inserted', v_items_inserted, 'payment_status', v_payment_status, 'success', true
        );
      WHEN OTHERS THEN
        RAISE;
    END;
  WHEN OTHERS THEN
    -- Log error and re-raise
    RAISE EXCEPTION 'Error creating order: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_order_with_items TO authenticated;
GRANT EXECUTE ON FUNCTION create_order_with_items TO anon;

-- Add comment for documentation
COMMENT ON FUNCTION create_order_with_items IS 'Creates an order and its items atomically in a single transaction. Generates order number internally if not provided, preventing race conditions. Sets payment_status to pending for Razorpay/PhonePe orders until payment is confirmed.';

-- Grant necessary permissions on daily_order_counters table
GRANT SELECT, INSERT, UPDATE ON public.daily_order_counters TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.daily_order_counters TO anon;

-- Success message
SELECT '✅ All fixes applied successfully!' as status;
SELECT '  ✓ Cafe prefixes fixed: Pizza Bakers = PBA, Pizza Picasso = PPI' as fix1;
SELECT '  ✓ Atomic counter table created for truly atomic order number generation' as fix2;
SELECT '  ✓ Order numbers now generated atomically (no more race conditions!)' as fix3;
SELECT '  ✓ create_order_with_items updated to generate order numbers internally' as fix4;

