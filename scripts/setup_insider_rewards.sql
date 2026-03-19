-- =====================================================
-- 🍕 INSIDER REWARDS — Order Milestone System
-- =====================================================
-- Milestones (off-campus delivery only):
--   🍕 Newbie:   5 orders in 7 days  → ₹50 off  (min ₹200, valid 3 days)
--   🔥 Foodie:   10 orders in 15 days → ₹120 off (min ₹350, valid 5 days)
--   👑 OG:       15 orders in 30 days → ₹200 off (min ₹500, valid 7 days)
-- =====================================================

-- 1. Create milestone_rewards table to track user achievements
CREATE TABLE IF NOT EXISTS public.milestone_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL CHECK (milestone_type IN ('newbie', 'foodie', 'og')),
  orders_counted INTEGER NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code TEXT,
  achieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  redeemed BOOLEAN DEFAULT false,
  notification_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_milestone_rewards_user ON public.milestone_rewards(user_id, milestone_type);
CREATE INDEX IF NOT EXISTS idx_milestone_rewards_achieved ON public.milestone_rewards(achieved_at);
CREATE INDEX IF NOT EXISTS idx_milestone_rewards_coupon ON public.milestone_rewards(coupon_id);

-- Enable RLS
ALTER TABLE public.milestone_rewards ENABLE ROW LEVEL SECURITY;

-- RLS: Users can view their own milestones
DROP POLICY IF EXISTS "Users can view own milestones" ON public.milestone_rewards;
CREATE POLICY "Users can view own milestones" ON public.milestone_rewards
  FOR SELECT USING (user_id = auth.uid());

-- RLS: System can insert (via SECURITY DEFINER functions)
DROP POLICY IF EXISTS "System can insert milestones" ON public.milestone_rewards;
CREATE POLICY "System can insert milestones" ON public.milestone_rewards
  FOR INSERT WITH CHECK (true);

-- RLS: System can update (for marking redeemed)
DROP POLICY IF EXISTS "System can update milestones" ON public.milestone_rewards;
CREATE POLICY "System can update milestones" ON public.milestone_rewards
  FOR UPDATE USING (true);

-- Grant permissions
GRANT SELECT ON public.milestone_rewards TO authenticated;
GRANT INSERT ON public.milestone_rewards TO authenticated;
GRANT UPDATE ON public.milestone_rewards TO authenticated;

-- =====================================================
-- 2. Function to generate unique coupon code
-- =====================================================
CREATE OR REPLACE FUNCTION generate_milestone_coupon_code(prefix TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
  full_code TEXT;
BEGIN
  -- Generate 4 random chars
  FOR i IN 1..4 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
  END LOOP;
  full_code := prefix || '-' || result;
  
  -- Check uniqueness, regenerate if needed
  WHILE EXISTS (SELECT 1 FROM public.coupons WHERE code = full_code) LOOP
    result := '';
    FOR i IN 1..4 LOOP
      result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
    END LOOP;
    full_code := prefix || '-' || result;
  END LOOP;
  
  RETURN full_code;
END;
$$;

-- =====================================================
-- 3. Main function: Check and award milestones
-- =====================================================
CREATE OR REPLACE FUNCTION check_and_award_milestones(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count_7d INTEGER;
  v_count_15d INTEGER;
  v_count_30d INTEGER;
  v_now TIMESTAMPTZ := NOW();
  v_result JSONB := '[]'::JSONB;
  v_coupon_id UUID;
  v_coupon_code TEXT;
  v_already_achieved BOOLEAN;
BEGIN
  -- Count completed off-campus delivery orders in each window
  -- Only count orders from off-campus cafes
  SELECT COUNT(*) INTO v_count_7d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '7 days';

  SELECT COUNT(*) INTO v_count_15d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '15 days';

  SELECT COUNT(*) INTO v_count_30d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '30 days';

  -- ── 🍕 NEWBIE: 5 orders in 7 days → ₹50 off ──
  IF v_count_7d >= 5 THEN
    -- Check if already achieved in this window
    SELECT EXISTS (
      SELECT 1 FROM public.milestone_rewards
      WHERE user_id = p_user_id
        AND milestone_type = 'newbie'
        AND achieved_at >= v_now - INTERVAL '7 days'
    ) INTO v_already_achieved;

    IF NOT v_already_achieved THEN
      v_coupon_code := generate_milestone_coupon_code('NEWBIE');
      
      INSERT INTO public.coupons (code, name, description, discount_type, discount_value, min_order_amount, max_discount, is_active, valid_from, valid_until, usage_limit, used_count, location_scope)
      VALUES (v_coupon_code, '🍕 Newbie Reward', 'Insider Reward: 5 orders in 7 days! ₹50 off your next order.', 'fixed', 50, 200, 50, true, v_now, v_now + INTERVAL '3 days', 1, 0, 'off_campus')
      RETURNING id INTO v_coupon_id;

      INSERT INTO public.milestone_rewards (user_id, milestone_type, orders_counted, window_start, window_end, coupon_id, coupon_code)
      VALUES (p_user_id, 'newbie', v_count_7d, v_now - INTERVAL '7 days', v_now, v_coupon_id, v_coupon_code);

      v_result := v_result || jsonb_build_object(
        'milestone', 'newbie',
        'label', '🍕 Newbie',
        'coupon_code', v_coupon_code,
        'discount', 50,
        'min_order', 200,
        'valid_days', 3
      );
    END IF;
  END IF;

  -- ── 🔥 FOODIE: 10 orders in 15 days → ₹120 off ──
  IF v_count_15d >= 10 THEN
    SELECT EXISTS (
      SELECT 1 FROM public.milestone_rewards
      WHERE user_id = p_user_id
        AND milestone_type = 'foodie'
        AND achieved_at >= v_now - INTERVAL '15 days'
    ) INTO v_already_achieved;

    IF NOT v_already_achieved THEN
      v_coupon_code := generate_milestone_coupon_code('FOODIE');

      INSERT INTO public.coupons (code, name, description, discount_type, discount_value, min_order_amount, max_discount, is_active, valid_from, valid_until, usage_limit, used_count, location_scope)
      VALUES (v_coupon_code, '🔥 Foodie Reward', 'Insider Reward: 10 orders in 15 days! ₹120 off your next order.', 'fixed', 120, 350, 120, true, v_now, v_now + INTERVAL '5 days', 1, 0, 'off_campus')
      RETURNING id INTO v_coupon_id;

      INSERT INTO public.milestone_rewards (user_id, milestone_type, orders_counted, window_start, window_end, coupon_id, coupon_code)
      VALUES (p_user_id, 'foodie', v_count_15d, v_now - INTERVAL '15 days', v_now, v_coupon_id, v_coupon_code);

      v_result := v_result || jsonb_build_object(
        'milestone', 'foodie',
        'label', '🔥 Foodie',
        'coupon_code', v_coupon_code,
        'discount', 120,
        'min_order', 350,
        'valid_days', 5
      );
    END IF;
  END IF;

  -- ── 👑 OG: 15 orders in 30 days → ₹200 off ──
  IF v_count_30d >= 15 THEN
    SELECT EXISTS (
      SELECT 1 FROM public.milestone_rewards
      WHERE user_id = p_user_id
        AND milestone_type = 'og'
        AND achieved_at >= v_now - INTERVAL '30 days'
    ) INTO v_already_achieved;

    IF NOT v_already_achieved THEN
      v_coupon_code := generate_milestone_coupon_code('OG');

      INSERT INTO public.coupons (code, name, description, discount_type, discount_value, min_order_amount, max_discount, is_active, valid_from, valid_until, usage_limit, used_count, location_scope)
      VALUES (v_coupon_code, '👑 OG Reward', 'Insider Reward: 15 orders in 30 days! ₹200 off your next order.', 'fixed', 200, 500, 200, true, v_now, v_now + INTERVAL '7 days', 1, 0, 'off_campus')
      RETURNING id INTO v_coupon_id;

      INSERT INTO public.milestone_rewards (user_id, milestone_type, orders_counted, window_start, window_end, coupon_id, coupon_code)
      VALUES (p_user_id, 'og', v_count_30d, v_now - INTERVAL '30 days', v_now, v_coupon_id, v_coupon_code);

      v_result := v_result || jsonb_build_object(
        'milestone', 'og',
        'label', '👑 OG',
        'coupon_code', v_coupon_code,
        'discount', 200,
        'min_order', 500,
        'valid_days', 7
      );
    END IF;
  END IF;

  RETURN v_result;
END;
$$;

-- =====================================================
-- 4. Function to get user's milestone progress
-- =====================================================
CREATE OR REPLACE FUNCTION get_milestone_progress(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count_7d INTEGER;
  v_count_15d INTEGER;
  v_count_30d INTEGER;
  v_now TIMESTAMPTZ := NOW();
  v_newbie_achieved BOOLEAN;
  v_foodie_achieved BOOLEAN;
  v_og_achieved BOOLEAN;
  v_active_coupons JSONB;
BEGIN
  -- Count completed off-campus delivery orders
  SELECT COUNT(*) INTO v_count_7d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '7 days';

  SELECT COUNT(*) INTO v_count_15d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '15 days';

  SELECT COUNT(*) INTO v_count_30d
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  WHERE o.user_id = p_user_id
    AND o.status = 'completed'
    AND o.order_type = 'delivery'
    AND c.location_scope = 'off_campus'
    AND o.created_at >= v_now - INTERVAL '30 days';

  -- Check if already achieved in current window
  SELECT EXISTS (
    SELECT 1 FROM public.milestone_rewards
    WHERE user_id = p_user_id AND milestone_type = 'newbie'
      AND achieved_at >= v_now - INTERVAL '7 days'
  ) INTO v_newbie_achieved;

  SELECT EXISTS (
    SELECT 1 FROM public.milestone_rewards
    WHERE user_id = p_user_id AND milestone_type = 'foodie'
      AND achieved_at >= v_now - INTERVAL '15 days'
  ) INTO v_foodie_achieved;

  SELECT EXISTS (
    SELECT 1 FROM public.milestone_rewards
    WHERE user_id = p_user_id AND milestone_type = 'og'
      AND achieved_at >= v_now - INTERVAL '30 days'
  ) INTO v_og_achieved;

  -- Get active (unredeemed, unexpired) milestone coupons
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', mr.id,
    'milestone_type', mr.milestone_type,
    'coupon_code', mr.coupon_code,
    'discount_value', c.discount_value,
    'min_order_amount', c.min_order_amount,
    'valid_until', c.valid_until,
    'is_used', c.used_count >= COALESCE(c.usage_limit, 999999)
  )), '[]'::JSONB) INTO v_active_coupons
  FROM public.milestone_rewards mr
  JOIN public.coupons c ON c.id = mr.coupon_id
  WHERE mr.user_id = p_user_id
    AND c.is_active = true
    AND (c.valid_until IS NULL OR c.valid_until > v_now)
    AND c.used_count < COALESCE(c.usage_limit, 999999);

  RETURN jsonb_build_object(
    'milestones', jsonb_build_object(
      'newbie', jsonb_build_object(
        'label', '🍕 Newbie',
        'required', 5,
        'current', LEAST(v_count_7d, 5),
        'window_days', 7,
        'reward', '₹50 off',
        'discount', 50,
        'min_order', 200,
        'achieved', v_newbie_achieved
      ),
      'foodie', jsonb_build_object(
        'label', '🔥 Foodie',
        'required', 10,
        'current', LEAST(v_count_15d, 10),
        'window_days', 15,
        'reward', '₹120 off',
        'discount', 120,
        'min_order', 350,
        'achieved', v_foodie_achieved
      ),
      'og', jsonb_build_object(
        'label', '👑 OG',
        'required', 15,
        'current', LEAST(v_count_30d, 15),
        'window_days', 30,
        'reward', '₹200 off',
        'discount', 200,
        'min_order', 500,
        'achieved', v_og_achieved
      )
    ),
    'active_coupons', v_active_coupons,
    'total_off_campus_7d', v_count_7d,
    'total_off_campus_15d', v_count_15d,
    'total_off_campus_30d', v_count_30d
  );
END;
$$;

-- =====================================================
-- 5. Trigger: Auto-check milestones on order completion
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_check_milestones()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cafe_scope TEXT;
  v_result JSONB;
BEGIN
  -- Only fire when order status changes to 'completed'
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Only for delivery orders
    IF NEW.order_type = 'delivery' THEN
      -- Check if this is an off-campus cafe
      SELECT location_scope INTO v_cafe_scope
      FROM public.cafes WHERE id = NEW.cafe_id;

      IF v_cafe_scope = 'off_campus' THEN
        v_result := check_and_award_milestones(NEW.user_id);
        -- Result is logged; push notification is sent from the edge function
        IF jsonb_array_length(v_result) > 0 THEN
          RAISE NOTICE 'Milestone(s) achieved for user %: %', NEW.user_id, v_result;
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Drop existing trigger if any
DROP TRIGGER IF EXISTS trigger_milestone_check ON public.orders;

-- Create trigger
CREATE TRIGGER trigger_milestone_check
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION trigger_check_milestones();

-- =====================================================
-- 6. Grant execute permissions
-- =====================================================
GRANT EXECUTE ON FUNCTION check_and_award_milestones(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_milestone_progress(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION generate_milestone_coupon_code(TEXT) TO authenticated;

-- =====================================================
-- Verification
-- =====================================================
SELECT '✅ Insider Rewards system created successfully!' as status;
SELECT 'Tables: milestone_rewards' as created;
SELECT 'Functions: check_and_award_milestones, get_milestone_progress, trigger_check_milestones' as created;
SELECT 'Trigger: trigger_milestone_check (fires on order completion)' as created;

