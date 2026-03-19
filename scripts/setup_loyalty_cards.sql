-- =====================================================
-- 🎴 LOYALTY CARD — Per-Cafe Punch Card System
-- =====================================================
-- Rules:
--   • Per-cafe: each cafe has its own card per user
--   • 9 qualifying delivery orders (₹149+ subtotal) = ₹200 off 10th order
--   • Resets after redemption
--   • Only completed delivery orders count
-- =====================================================

-- 1. Add cafe_id column to coupons table (for cafe-specific coupons)
ALTER TABLE public.coupons
ADD COLUMN IF NOT EXISTS cafe_id UUID REFERENCES public.cafes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_coupons_cafe_id ON public.coupons(cafe_id) WHERE cafe_id IS NOT NULL;

-- 2. Create loyalty_cards table
CREATE TABLE IF NOT EXISTS public.loyalty_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  punch_count INTEGER NOT NULL DEFAULT 0,          -- current punches (0-9)
  total_punches INTEGER NOT NULL DEFAULT 0,         -- lifetime punches
  total_rewards_earned INTEGER NOT NULL DEFAULT 0,  -- lifetime rewards count
  last_punch_at TIMESTAMPTZ,
  reward_coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL,  -- active reward coupon (if earned)
  reward_coupon_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, cafe_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_user ON public.loyalty_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_cafe ON public.loyalty_cards(cafe_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_cards_user_cafe ON public.loyalty_cards(user_id, cafe_id);

-- Enable RLS
ALTER TABLE public.loyalty_cards ENABLE ROW LEVEL SECURITY;

-- RLS: Users can view their own loyalty cards
DROP POLICY IF EXISTS "Users can view own loyalty cards" ON public.loyalty_cards;
CREATE POLICY "Users can view own loyalty cards" ON public.loyalty_cards
  FOR SELECT USING (user_id = auth.uid());

-- RLS: System can insert/update (via SECURITY DEFINER functions)
DROP POLICY IF EXISTS "System can insert loyalty cards" ON public.loyalty_cards;
CREATE POLICY "System can insert loyalty cards" ON public.loyalty_cards
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "System can update loyalty cards" ON public.loyalty_cards;
CREATE POLICY "System can update loyalty cards" ON public.loyalty_cards
  FOR UPDATE USING (true);

-- Cafe staff can view loyalty cards for their cafe
DROP POLICY IF EXISTS "Cafe staff can view loyalty cards" ON public.loyalty_cards;
CREATE POLICY "Cafe staff can view loyalty cards" ON public.loyalty_cards
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.cafe_id = loyalty_cards.cafe_id
        AND cs.user_id = auth.uid()
        AND cs.is_active = true
    )
  );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.loyalty_cards TO authenticated;

-- =====================================================
-- 3. Function: Punch the loyalty card on order completion
-- =====================================================
CREATE OR REPLACE FUNCTION punch_loyalty_card(p_user_id UUID, p_cafe_id UUID, p_order_total DECIMAL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_card public.loyalty_cards%ROWTYPE;
  v_new_punch_count INTEGER;
  v_coupon_code TEXT;
  v_coupon_id UUID;
  v_cafe_name TEXT;
  v_result JSONB := '{}'::JSONB;
BEGIN
  -- Only count orders with subtotal >= 149
  IF p_order_total < 149 THEN
    RETURN jsonb_build_object('punched', false, 'reason', 'Order below ₹149 minimum');
  END IF;

  -- Get cafe name for coupon description
  SELECT name INTO v_cafe_name FROM public.cafes WHERE id = p_cafe_id;

  -- Get or create loyalty card
  INSERT INTO public.loyalty_cards (user_id, cafe_id, punch_count, total_punches, last_punch_at)
  VALUES (p_user_id, p_cafe_id, 0, 0, now())
  ON CONFLICT (user_id, cafe_id) DO NOTHING;

  -- Lock the row for update
  SELECT * INTO v_card
  FROM public.loyalty_cards
  WHERE user_id = p_user_id AND cafe_id = p_cafe_id
  FOR UPDATE;

  -- If they already have an unclaimed reward, just punch but don't generate another
  IF v_card.reward_coupon_id IS NOT NULL THEN
    -- Check if the existing reward coupon is still valid
    IF EXISTS (
      SELECT 1 FROM public.coupons
      WHERE id = v_card.reward_coupon_id
        AND is_active = true
        AND used_count < COALESCE(usage_limit, 999999)
        AND (valid_until IS NULL OR valid_until > now())
    ) THEN
      -- They have an active reward, don't add more punches until they use it
      RETURN jsonb_build_object(
        'punched', false,
        'reason', 'Active reward coupon exists — use it first!',
        'reward_coupon_code', v_card.reward_coupon_code,
        'punch_count', v_card.punch_count
      );
    ELSE
      -- Reward expired or used, clear it and continue
      UPDATE public.loyalty_cards
      SET reward_coupon_id = NULL, reward_coupon_code = NULL
      WHERE id = v_card.id;
    END IF;
  END IF;

  v_new_punch_count := v_card.punch_count + 1;

  -- Check if they hit 9 punches → generate reward
  IF v_new_punch_count >= 9 THEN
    -- Generate unique coupon code
    v_coupon_code := generate_milestone_coupon_code('LOYAL');

    -- Create cafe-specific coupon
    INSERT INTO public.coupons (
      code, name, description, discount_type, discount_value,
      min_order_amount, max_discount, is_active, valid_from, valid_until,
      usage_limit, used_count, cafe_id
    ) VALUES (
      v_coupon_code,
      '🎴 Loyalty Reward — ' || v_cafe_name,
      'You completed 9 orders at ' || v_cafe_name || '! Enjoy ₹200 off your next order.',
      'fixed', 200,
      0, 200, true, now(), now() + INTERVAL '7 days',
      1, 0, p_cafe_id
    ) RETURNING id INTO v_coupon_id;

    -- Reset punch count and set reward
    UPDATE public.loyalty_cards
    SET punch_count = 0,
        total_punches = total_punches + 1,
        total_rewards_earned = total_rewards_earned + 1,
        last_punch_at = now(),
        reward_coupon_id = v_coupon_id,
        reward_coupon_code = v_coupon_code,
        updated_at = now()
    WHERE id = v_card.id;

    v_result := jsonb_build_object(
      'punched', true,
      'punch_count', 0,
      'reward_earned', true,
      'coupon_code', v_coupon_code,
      'coupon_id', v_coupon_id,
      'cafe_name', v_cafe_name,
      'message', '🎉 9 orders complete! You earned ₹200 off at ' || v_cafe_name || '!'
    );
  ELSE
    -- Just increment punch
    UPDATE public.loyalty_cards
    SET punch_count = v_new_punch_count,
        total_punches = total_punches + 1,
        last_punch_at = now(),
        updated_at = now()
    WHERE id = v_card.id;

    v_result := jsonb_build_object(
      'punched', true,
      'punch_count', v_new_punch_count,
      'reward_earned', false,
      'remaining', 9 - v_new_punch_count,
      'message', v_new_punch_count || '/9 punches at ' || v_cafe_name
    );
  END IF;

  RETURN v_result;
END;
$$;

-- =====================================================
-- 4. Function: Get user's loyalty card for a specific cafe
-- =====================================================
CREATE OR REPLACE FUNCTION get_loyalty_card(p_user_id UUID, p_cafe_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_card public.loyalty_cards%ROWTYPE;
  v_cafe_name TEXT;
  v_coupon_valid BOOLEAN := false;
  v_coupon_expires TIMESTAMPTZ;
BEGIN
  SELECT name INTO v_cafe_name FROM public.cafes WHERE id = p_cafe_id;

  SELECT * INTO v_card
  FROM public.loyalty_cards
  WHERE user_id = p_user_id AND cafe_id = p_cafe_id;

  -- If no card exists yet, return default
  IF v_card.id IS NULL THEN
    RETURN jsonb_build_object(
      'exists', false,
      'punch_count', 0,
      'total_punches', 0,
      'total_rewards_earned', 0,
      'has_reward', false,
      'cafe_name', v_cafe_name
    );
  END IF;

  -- Check if reward coupon is still valid
  IF v_card.reward_coupon_id IS NOT NULL THEN
    SELECT 
      (is_active = true AND used_count < COALESCE(usage_limit, 999999) AND (valid_until IS NULL OR valid_until > now())),
      valid_until
    INTO v_coupon_valid, v_coupon_expires
    FROM public.coupons
    WHERE id = v_card.reward_coupon_id;

    -- If coupon expired/used, clear it from the card
    IF NOT v_coupon_valid THEN
      UPDATE public.loyalty_cards
      SET reward_coupon_id = NULL, reward_coupon_code = NULL, updated_at = now()
      WHERE id = v_card.id;
      
      v_card.reward_coupon_id := NULL;
      v_card.reward_coupon_code := NULL;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'exists', true,
    'punch_count', v_card.punch_count,
    'total_punches', v_card.total_punches,
    'total_rewards_earned', v_card.total_rewards_earned,
    'has_reward', v_coupon_valid,
    'reward_coupon_code', v_card.reward_coupon_code,
    'reward_coupon_expires', v_coupon_expires,
    'last_punch_at', v_card.last_punch_at,
    'cafe_name', v_cafe_name
  );
END;
$$;

-- =====================================================
-- 5. Function: Get all loyalty cards for a user
-- =====================================================
CREATE OR REPLACE FUNCTION get_all_loyalty_cards(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cards JSONB;
BEGIN
  SELECT COALESCE(jsonb_agg(card_data ORDER BY card_data->>'punch_count' DESC), '[]'::JSONB)
  INTO v_cards
  FROM (
    SELECT jsonb_build_object(
      'cafe_id', lc.cafe_id,
      'cafe_name', c.name,
      'cafe_image', c.image_url,
      'punch_count', lc.punch_count,
      'total_punches', lc.total_punches,
      'total_rewards_earned', lc.total_rewards_earned,
      'has_reward', CASE 
        WHEN lc.reward_coupon_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM public.coupons cp
          WHERE cp.id = lc.reward_coupon_id
            AND cp.is_active = true
            AND cp.used_count < COALESCE(cp.usage_limit, 999999)
            AND (cp.valid_until IS NULL OR cp.valid_until > now())
        ) THEN true ELSE false END,
      'reward_coupon_code', lc.reward_coupon_code,
      'last_punch_at', lc.last_punch_at
    ) AS card_data
    FROM public.loyalty_cards lc
    JOIN public.cafes c ON c.id = lc.cafe_id
    WHERE lc.user_id = p_user_id
      AND (lc.punch_count > 0 OR lc.reward_coupon_id IS NOT NULL)
  ) sub;

  RETURN v_cards;
END;
$$;

-- =====================================================
-- 6. Trigger: Auto-punch on order completion
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_punch_loyalty_card()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Only fire when order status changes to 'completed'
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Only for delivery orders
    IF NEW.order_type = 'delivery' THEN
      v_result := punch_loyalty_card(NEW.user_id, NEW.cafe_id, NEW.total_amount);
      IF (v_result->>'reward_earned')::BOOLEAN = true THEN
        RAISE NOTICE 'Loyalty reward earned for user % at cafe %: %', NEW.user_id, NEW.cafe_id, v_result;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Drop existing trigger if any
DROP TRIGGER IF EXISTS trigger_loyalty_punch ON public.orders;

-- Create trigger (runs after the milestone trigger)
CREATE TRIGGER trigger_loyalty_punch
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION trigger_punch_loyalty_card();

-- =====================================================
-- 7. Clear reward when coupon is used (via coupon used_count update)
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_clear_loyalty_reward_on_use()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When a coupon's used_count increases to meet/exceed its limit, clear it from loyalty cards
  IF NEW.used_count >= COALESCE(NEW.usage_limit, 999999) AND OLD.used_count < COALESCE(OLD.usage_limit, 999999) THEN
    UPDATE public.loyalty_cards
    SET reward_coupon_id = NULL, reward_coupon_code = NULL, updated_at = now()
    WHERE reward_coupon_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_clear_loyalty_on_coupon_use ON public.coupons;
CREATE TRIGGER trigger_clear_loyalty_on_coupon_use
  AFTER UPDATE OF used_count ON public.coupons
  FOR EACH ROW
  EXECUTE FUNCTION trigger_clear_loyalty_reward_on_use();

-- =====================================================
-- 8. Grant execute permissions
-- =====================================================
GRANT EXECUTE ON FUNCTION punch_loyalty_card(UUID, UUID, DECIMAL) TO authenticated;
GRANT EXECUTE ON FUNCTION get_loyalty_card(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_loyalty_cards(UUID) TO authenticated;

-- =====================================================
-- Verification
-- =====================================================
SELECT '✅ Loyalty Card system created successfully!' as status;
SELECT 'Tables: loyalty_cards + coupons.cafe_id column' as created;
SELECT 'Functions: punch_loyalty_card, get_loyalty_card, get_all_loyalty_cards' as created;
SELECT 'Triggers: trigger_loyalty_punch (on order completion), trigger_clear_loyalty_on_coupon_use' as created;

