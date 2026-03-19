-- =====================================================
-- DEFINITIVE FIX: create_order_with_items
-- =====================================================
-- Fixes:
--   1. Duplicate generate_daily_order_number calls (was calling twice per attempt)
--   2. Better error handling with actual error messages
--   3. Self-healing counter sync from atomic version
--   4. All parameters Checkout.tsx needs
-- =====================================================

-- Step 0: Reset the Pizza Picasso counter (it's been messed up by failed attempts)
-- Also reset ALL cafe counters to their actual global max
DO $$
DECLARE
  cafe_rec RECORD;
  v_prefix TEXT;
  v_max INTEGER;
BEGIN
  FOR cafe_rec IN SELECT id, name FROM public.cafes WHERE is_active = true
  LOOP
    v_prefix := public.get_cafe_prefix(cafe_rec.name);
    
    SELECT COALESCE(MAX(
      CASE 
        WHEN order_number ~ ('^' || v_prefix || '[0-9]+$') THEN
          CAST(SUBSTR(order_number, LENGTH(v_prefix) + 1) AS INTEGER)
        ELSE 0
      END
    ), 0) INTO v_max
    FROM public.orders
    WHERE cafe_id = cafe_rec.id;
    
    INSERT INTO public.daily_order_counters (cafe_id, order_date, current_counter)
    VALUES (cafe_rec.id, CURRENT_DATE, v_max)
    ON CONFLICT (cafe_id, order_date)
    DO UPDATE SET current_counter = GREATEST(daily_order_counters.current_counter, v_max),
                  updated_at = now();
    
    IF v_max > 0 THEN
      RAISE NOTICE 'Synced % (%) counter to %', cafe_rec.name, v_prefix, v_max;
    END IF;
  END LOOP;
END $$;

-- Step 1: Drop ALL existing versions of create_order_with_items
DO $$
DECLARE
  func_record RECORD;
BEGIN
  FOR func_record IN 
    SELECT p.proname, pg_get_function_identity_arguments(p.oid) as args
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'create_order_with_items'
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS public.%I(%s) CASCADE', 
      func_record.proname, func_record.args);
    RAISE NOTICE 'Dropped: create_order_with_items(%)', func_record.args;
  END LOOP;
END $$;

-- Step 2: Create the DEFINITIVE version
CREATE OR REPLACE FUNCTION public.create_order_with_items(
  -- Required parameters
  p_user_id UUID,
  p_cafe_id UUID,
  p_total_amount NUMERIC,
  p_delivery_block TEXT,
  p_order_items JSONB,
  
  -- Optional parameters (ALL that Checkout.tsx sends)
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
  p_points_redeemed INTEGER DEFAULT 0,
  p_original_total_amount NUMERIC DEFAULT NULL,
  p_referral_code_used TEXT DEFAULT NULL,
  p_discount_amount NUMERIC DEFAULT 0,
  p_team_member_credit NUMERIC DEFAULT 0,
  p_estimated_delivery TIMESTAMPTZ DEFAULT NULL,
  p_order_number TEXT DEFAULT NULL,
  p_commission_amount NUMERIC DEFAULT 0,
  p_delivery_distance_km NUMERIC DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
  v_item JSONB;
  v_items_inserted INTEGER := 0;
  v_payment_status TEXT;
  v_order_number TEXT;
  v_cafe_prefix TEXT;
  v_actual_max INTEGER;
  v_attempt INTEGER := 0;
  v_max_attempts INTEGER := 5;
BEGIN
  -- Validate inputs
  IF p_cafe_id IS NULL THEN
    RAISE EXCEPTION 'cafe_id is required';
  END IF;
  
  IF p_total_amount IS NULL OR p_total_amount < 0 THEN
    RAISE EXCEPTION 'total_amount must be >= 0, got: %', p_total_amount;
  END IF;
  
  IF p_order_items IS NULL OR jsonb_array_length(p_order_items) = 0 THEN
    RAISE EXCEPTION 'order_items cannot be empty';
  END IF;
  
  IF p_delivery_block IS NULL OR p_delivery_block = '' THEN
    RAISE EXCEPTION 'delivery_block is required';
  END IF;
  
  -- Set default estimated_delivery
  IF p_estimated_delivery IS NULL THEN
    p_estimated_delivery := NOW() + INTERVAL '30 minutes';
  END IF;
  
  -- Determine payment_status
  IF p_payment_method IN ('razorpay', 'phonepe') THEN
    v_payment_status := 'pending';
  ELSE
    v_payment_status := 'paid';
  END IF;
  
  -- Generate order number ONCE (not twice!)
  IF p_order_number IS NULL OR p_order_number = '' THEN
    v_order_number := public.generate_daily_order_number(p_cafe_id);
  ELSE
    v_order_number := p_order_number;
  END IF;
  
  -- Retry loop for order creation (handles unique_violation gracefully)
  LOOP
    v_attempt := v_attempt + 1;
    
    BEGIN
      INSERT INTO orders (
        user_id, cafe_id, order_number, order_type, total_amount, original_total_amount,
        delivery_block, table_number, delivery_address, delivery_latitude, delivery_longitude,
        delivery_notes, customer_name, phone_number, payment_method, payment_status,
        points_earned, points_redeemed, referral_code_used, discount_amount, team_member_credit,
        status, estimated_delivery, commission_amount, delivery_distance_km,
        created_at, updated_at
      ) VALUES (
        p_user_id, p_cafe_id, v_order_number, p_order_type, p_total_amount,
        COALESCE(p_original_total_amount, p_total_amount),
        p_delivery_block::block_type,
        p_table_number, p_delivery_address, p_delivery_latitude, p_delivery_longitude,
        p_delivery_notes, p_customer_name, p_phone_number, p_payment_method, v_payment_status,
        COALESCE(p_points_earned, 0), COALESCE(p_points_redeemed, 0),
        p_referral_code_used, COALESCE(p_discount_amount, 0), COALESCE(p_team_member_credit, 0),
        'received', p_estimated_delivery,
        COALESCE(p_commission_amount, 0), p_delivery_distance_km,
        NOW(), NOW()
      )
      RETURNING id INTO v_order_id;
      
      -- INSERT succeeded, exit loop
      EXIT;
      
    EXCEPTION
      WHEN unique_violation THEN
        -- Order number already exists, generate a new one and retry
        IF v_attempt >= v_max_attempts THEN
          -- Last resort: sync counter to global max and try once more
          SELECT public.get_cafe_prefix(name) INTO v_cafe_prefix
          FROM public.cafes WHERE id = p_cafe_id;
          
          SELECT COALESCE(MAX(
            CASE 
              WHEN o.order_number ~ ('^' || v_cafe_prefix || '[0-9]+$') THEN
                CAST(SUBSTR(o.order_number, LENGTH(v_cafe_prefix) + 1) AS INTEGER)
              ELSE 0
            END
          ), 0) INTO v_actual_max
          FROM public.orders o WHERE o.cafe_id = p_cafe_id;
          
          UPDATE public.daily_order_counters
          SET current_counter = v_actual_max,
              updated_at = now()
          WHERE cafe_id = p_cafe_id AND order_date = CURRENT_DATE;
          
          v_order_number := public.generate_daily_order_number(p_cafe_id);
          
          -- Final attempt
          INSERT INTO orders (
            user_id, cafe_id, order_number, order_type, total_amount, original_total_amount,
            delivery_block, table_number, delivery_address, delivery_latitude, delivery_longitude,
            delivery_notes, customer_name, phone_number, payment_method, payment_status,
            points_earned, points_redeemed, referral_code_used, discount_amount, team_member_credit,
            status, estimated_delivery, commission_amount, delivery_distance_km,
            created_at, updated_at
          ) VALUES (
            p_user_id, p_cafe_id, v_order_number, p_order_type, p_total_amount,
            COALESCE(p_original_total_amount, p_total_amount),
            p_delivery_block::block_type,
            p_table_number, p_delivery_address, p_delivery_latitude, p_delivery_longitude,
            p_delivery_notes, p_customer_name, p_phone_number, p_payment_method, v_payment_status,
            COALESCE(p_points_earned, 0), COALESCE(p_points_redeemed, 0),
            p_referral_code_used, COALESCE(p_discount_amount, 0), COALESCE(p_team_member_credit, 0),
            'received', p_estimated_delivery,
            COALESCE(p_commission_amount, 0), p_delivery_distance_km,
            NOW(), NOW()
          )
          RETURNING id INTO v_order_id;
          
          EXIT;
        END IF;
        
        -- Generate new order number and retry
        v_order_number := public.generate_daily_order_number(p_cafe_id);
        CONTINUE;
        
      WHEN invalid_text_representation THEN
        -- Bad enum cast (e.g., delivery_block value not in block_type enum)
        RAISE EXCEPTION 'Invalid delivery block "%" - not a valid block_type. Valid values: %', 
          p_delivery_block, (SELECT enum_range(NULL::block_type));
          
      WHEN OTHERS THEN
        RAISE EXCEPTION 'Order creation failed (attempt %): % [SQLSTATE: %]', 
          v_attempt, SQLERRM, SQLSTATE;
    END;
  END LOOP;
  
  -- Validate order was created
  IF v_order_id IS NULL THEN
    RAISE EXCEPTION 'Failed to create order - no ID returned';
  END IF;
  
  -- Insert order items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_order_items)
  LOOP
    INSERT INTO order_items (
      order_id, menu_item_id, quantity, unit_price, total_price, special_instructions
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
  
  IF v_items_inserted = 0 THEN
    DELETE FROM orders WHERE id = v_order_id;
    RAISE EXCEPTION 'No order items were inserted';
  END IF;
  
  -- Return success
  RETURN json_build_object(
    'success', true,
    'id', v_order_id,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'items_inserted', v_items_inserted,
    'payment_status', v_payment_status
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'create_order_with_items failed: % [SQLSTATE: %]', SQLERRM, SQLSTATE;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.create_order_with_items TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_items TO anon;

COMMENT ON FUNCTION public.create_order_with_items IS 'DEFINITIVE version. Creates order + items atomically. Self-healing counter. All params supported.';

-- Verify
SELECT 'create_order_with_items deployed!' as status;
SELECT p.proname, pg_get_function_identity_arguments(p.oid) as args
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' AND p.proname = 'create_order_with_items';

