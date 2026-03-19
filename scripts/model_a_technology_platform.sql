-- =====================================================
-- MODEL A: TECHNOLOGY PLATFORM — Complete Setup
-- =====================================================
-- Food Club (Plattr Technologies LLP) operates as a technology platform:
--   - NO GST charged to customers on food
--   - Customer pays: Food price + Delivery charge
--   - Food Club invoices cafes: 10% commission + delivery charge + 18% GST on both
--   - Food Club files GST only on their service income (commission + delivery)
-- =====================================================

-- =====================================================
-- STEP 1: DISABLE GST FOR ALL CAFES (no customer-facing GST)
-- =====================================================
-- The enable_gst flag controls whether GST is shown/charged to customers.
-- Under Model A, the cafe sells food directly to the customer — no GST on food.
-- Food Club only charges GST on its OWN services (commission + delivery facilitation).

UPDATE public.cafes
SET enable_gst = false
WHERE enable_gst = true;

-- Verify
SELECT name, enable_gst, location_scope 
FROM public.cafes 
ORDER BY name;

-- =====================================================
-- STEP 2: ADD delivery_charge COLUMN TO ORDERS (if not exists)
-- =====================================================
-- We need to store delivery_charge PER ORDER so commission invoices
-- can accurately calculate delivery facilitation fees.

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10,2) DEFAULT 0;

COMMENT ON COLUMN public.orders.delivery_charge IS 
'Delivery charge for this order. Kept by platform. Used for commission invoicing.';

-- =====================================================
-- STEP 3: UPDATE create_order_with_items TO STORE delivery_charge
-- =====================================================
-- Drop all existing versions first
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

-- Recreate with p_delivery_charge parameter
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
  p_delivery_distance_km NUMERIC DEFAULT NULL,
  p_delivery_charge NUMERIC DEFAULT 0  -- NEW: store delivery charge per order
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
        status, estimated_delivery, commission_amount, delivery_distance_km, delivery_charge,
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
        COALESCE(p_commission_amount, 0), p_delivery_distance_km, COALESCE(p_delivery_charge, 0),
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
            status, estimated_delivery, commission_amount, delivery_distance_km, delivery_charge,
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
            COALESCE(p_commission_amount, 0), p_delivery_distance_km, COALESCE(p_delivery_charge, 0),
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

COMMENT ON FUNCTION public.create_order_with_items IS 'Model A version. Creates order + items atomically. Now stores delivery_charge per order.';

-- =====================================================
-- STEP 4: ADD delivery_charges TO commission_invoices TABLE
-- =====================================================
ALTER TABLE public.commission_invoices
ADD COLUMN IF NOT EXISTS delivery_charges DECIMAL(12,2) DEFAULT 0;

COMMENT ON COLUMN public.commission_invoices.delivery_charges IS 
'Total delivery facilitation fees for the invoice period.';

-- =====================================================
-- STEP 5: BACKFILL delivery_charge FOR PAST ORDERS
-- =====================================================
-- For past delivery orders that have delivery_charge = 0 or NULL,
-- backfill from the cafe's current delivery_charge setting.
-- This gives us approximate historical data for invoicing.

UPDATE public.orders o
SET delivery_charge = COALESCE(c.delivery_charge, 
  CASE WHEN c.location_scope = 'off_campus' THEN 25
       WHEN c.location_scope = 'ghs' THEN 10
       ELSE 0
  END
)
FROM public.cafes c
WHERE o.cafe_id = c.id
  AND o.order_type = 'delivery'
  AND (o.delivery_charge IS NULL OR o.delivery_charge = 0);

-- Verify backfill
SELECT 
  c.name,
  COUNT(o.id) as orders_backfilled,
  AVG(o.delivery_charge) as avg_delivery_charge
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.order_type = 'delivery'
  AND o.delivery_charge > 0
GROUP BY c.name
ORDER BY c.name;

-- =====================================================
-- DONE! Summary:
-- =====================================================
-- 1. ✅ GST disabled for ALL cafes (customers see no GST)
-- 2. ✅ delivery_charge column ensured on orders table
-- 3. ✅ create_order_with_items stores delivery_charge per order
-- 4. ✅ Past orders backfilled with approximate delivery charges
-- 
-- 5. ✅ delivery_charges column added to commission_invoices
-- 
-- Next: Deploy updated edge function + Checkout.tsx changes
-- =====================================================

