-- =====================================================
-- 🔗 NEW REFERRAL SYSTEM — Friend-to-Friend
-- =====================================================
-- Rules:
--   • Every user gets a unique referral code auto-generated
--   • When someone uses your code: THEY get 10% off (max ₹50), off-campus only
--   • YOU (referrer) also get a 10% off coupon (max ₹50) for your next order
--   • Can't use your own code
--   • Each user can use a specific code only ONCE
--   • Unlimited people can use the same code
--   • No MOV
-- =====================================================

-- 1. Add my_referral_code column to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS my_referral_code VARCHAR(20) UNIQUE;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_profiles_my_referral_code 
ON public.profiles(my_referral_code) WHERE my_referral_code IS NOT NULL;

-- 2. Create referral_usages table (tracks who used whose code)
CREATE TABLE IF NOT EXISTS public.referral_usages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,   -- owner of the code
  redeemer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,   -- person who used the code
  referral_code VARCHAR(20) NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,           -- the order where it was used
  redeemer_discount DECIMAL(10,2) NOT NULL DEFAULT 0,                       -- discount given to redeemer
  referrer_reward_coupon_id UUID REFERENCES public.coupons(id) ON DELETE SET NULL, -- coupon given to referrer
  referrer_reward_coupon_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(referral_code, redeemer_id)  -- each user can use a code only once
);

CREATE INDEX IF NOT EXISTS idx_referral_usages_referrer ON public.referral_usages(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referral_usages_redeemer ON public.referral_usages(redeemer_id);
CREATE INDEX IF NOT EXISTS idx_referral_usages_code ON public.referral_usages(referral_code);

-- RLS
ALTER TABLE public.referral_usages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own referral usages" ON public.referral_usages;
CREATE POLICY "Users can view own referral usages" ON public.referral_usages
  FOR SELECT USING (referrer_id = auth.uid() OR redeemer_id = auth.uid());

DROP POLICY IF EXISTS "System can insert referral usages" ON public.referral_usages;
CREATE POLICY "System can insert referral usages" ON public.referral_usages
  FOR INSERT WITH CHECK (true);

GRANT SELECT, INSERT ON public.referral_usages TO authenticated;

-- =====================================================
-- 3. Function: Generate unique referral code from user's name
-- =====================================================
CREATE OR REPLACE FUNCTION generate_user_referral_code(p_full_name TEXT, p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base TEXT;
  v_code TEXT;
  v_suffix TEXT;
  v_attempts INTEGER := 0;
BEGIN
  -- Extract first name, uppercase, max 6 chars
  v_base := UPPER(TRIM(SPLIT_PART(COALESCE(p_full_name, 'USER'), ' ', 1)));
  v_base := REGEXP_REPLACE(v_base, '[^A-Z]', '', 'g');  -- only letters
  IF LENGTH(v_base) < 2 THEN
    v_base := 'USER';
  END IF;
  v_base := LEFT(v_base, 6);

  -- Try name + random 2-digit suffix
  LOOP
    v_suffix := LPAD(FLOOR(RANDOM() * 100)::TEXT, 2, '0');
    v_code := v_base || v_suffix;
    
    -- Check uniqueness
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE my_referral_code = v_code) THEN
      RETURN v_code;
    END IF;
    
    v_attempts := v_attempts + 1;
    
    -- After 10 attempts, use longer suffix
    IF v_attempts > 10 THEN
      v_suffix := LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
      v_code := LEFT(v_base, 4) || v_suffix;
      IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE my_referral_code = v_code) THEN
        RETURN v_code;
      END IF;
    END IF;
    
    -- Safety valve
    IF v_attempts > 50 THEN
      v_code := 'FC' || LEFT(p_user_id::TEXT, 6);
      RETURN v_code;
    END IF;
  END LOOP;
END;
$$;

-- =====================================================
-- 4. Generate codes for all existing users who don't have one
-- =====================================================
DO $$
DECLARE
  r RECORD;
  v_code TEXT;
BEGIN
  FOR r IN 
    SELECT id, full_name 
    FROM public.profiles 
    WHERE my_referral_code IS NULL
  LOOP
    v_code := generate_user_referral_code(r.full_name, r.id);
    UPDATE public.profiles SET my_referral_code = v_code WHERE id = r.id;
  END LOOP;
  
  RAISE NOTICE 'Generated referral codes for all existing users';
END $$;

-- =====================================================
-- 5. Trigger: Auto-generate code for new users
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_generate_referral_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.my_referral_code IS NULL THEN
    NEW.my_referral_code := generate_user_referral_code(NEW.full_name, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_auto_referral_code ON public.profiles;
CREATE TRIGGER trigger_auto_referral_code
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION trigger_generate_referral_code();

-- =====================================================
-- 6. Function: Validate referral code (new system)
-- =====================================================
CREATE OR REPLACE FUNCTION validate_new_referral_code(p_code TEXT, p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer RECORD;
BEGIN
  -- Empty code
  IF p_code IS NULL OR TRIM(p_code) = '' THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Referral code is required');
  END IF;

  -- Find code owner
  SELECT id, full_name, my_referral_code
  INTO v_referrer
  FROM public.profiles
  WHERE my_referral_code = UPPER(TRIM(p_code));

  IF v_referrer.id IS NULL THEN
    RETURN jsonb_build_object('valid', false, 'error', 'Invalid referral code');
  END IF;

  -- Can't use own code
  IF v_referrer.id = p_user_id THEN
    RETURN jsonb_build_object('valid', false, 'error', 'You cannot use your own referral code');
  END IF;

  -- Check if already used by this user
  IF EXISTS (
    SELECT 1 FROM public.referral_usages
    WHERE referral_code = UPPER(TRIM(p_code))
      AND redeemer_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('valid', false, 'error', 'You have already used this referral code');
  END IF;

  -- Valid!
  RETURN jsonb_build_object(
    'valid', true,
    'referrer_name', SPLIT_PART(v_referrer.full_name, ' ', 1),  -- first name only
    'referrer_id', v_referrer.id,
    'discount_percent', 10,
    'max_discount', 50
  );
END;
$$;

-- =====================================================
-- 7. Function: Apply referral after order is placed
--    Called from frontend after successful order
-- =====================================================
CREATE OR REPLACE FUNCTION apply_referral_reward(
  p_referral_code TEXT,
  p_redeemer_id UUID,
  p_order_id UUID,
  p_redeemer_discount DECIMAL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_id UUID;
  v_referrer_name TEXT;
  v_coupon_code TEXT;
  v_coupon_id UUID;
BEGIN
  -- Find referrer
  SELECT id, full_name INTO v_referrer_id, v_referrer_name
  FROM public.profiles
  WHERE my_referral_code = UPPER(TRIM(p_referral_code));

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid referral code');
  END IF;

  -- Generate reward coupon for referrer (10% off, max ₹50, off-campus, valid 7 days)
  v_coupon_code := generate_milestone_coupon_code('REF');

  INSERT INTO public.coupons (
    code, name, description, discount_type, discount_value,
    min_order_amount, max_discount, is_active, valid_from, valid_until,
    usage_limit, used_count, location_scope
  ) VALUES (
    v_coupon_code,
    '🔗 Referral Reward',
    'Someone used your referral code! Enjoy 10% off your next order.',
    'percentage', 10,
    0, 50, true, now(), now() + INTERVAL '7 days',
    1, 0, 'off_campus'
  ) RETURNING id INTO v_coupon_id;

  -- Record the usage
  INSERT INTO public.referral_usages (
    referrer_id, redeemer_id, referral_code, order_id,
    redeemer_discount, referrer_reward_coupon_id, referrer_reward_coupon_code
  ) VALUES (
    v_referrer_id, p_redeemer_id, UPPER(TRIM(p_referral_code)), p_order_id,
    p_redeemer_discount, v_coupon_id, v_coupon_code
  );

  RETURN jsonb_build_object(
    'success', true,
    'referrer_coupon_code', v_coupon_code,
    'referrer_id', v_referrer_id,
    'message', 'Referral reward applied!'
  );
END;
$$;

-- =====================================================
-- 8. Function: Get user's referral stats
-- =====================================================
CREATE OR REPLACE FUNCTION get_my_referral_stats(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
  v_total_referrals INTEGER;
  v_recent JSONB;
BEGIN
  -- Get user's code
  SELECT my_referral_code INTO v_code
  FROM public.profiles WHERE id = p_user_id;

  -- Count total people who used the code
  SELECT COUNT(*) INTO v_total_referrals
  FROM public.referral_usages
  WHERE referrer_id = p_user_id;

  -- Get recent referral rewards (last 5)
  SELECT COALESCE(jsonb_agg(row_data ORDER BY created_at DESC), '[]'::JSONB)
  INTO v_recent
  FROM (
    SELECT jsonb_build_object(
      'redeemer_name', SPLIT_PART(p.full_name, ' ', 1),
      'coupon_code', ru.referrer_reward_coupon_code,
      'created_at', ru.created_at
    ) AS row_data, ru.created_at
    FROM public.referral_usages ru
    JOIN public.profiles p ON p.id = ru.redeemer_id
    WHERE ru.referrer_id = p_user_id
    ORDER BY ru.created_at DESC
    LIMIT 5
  ) sub;

  RETURN jsonb_build_object(
    'my_code', v_code,
    'total_referrals', v_total_referrals,
    'recent_referrals', v_recent
  );
END;
$$;

-- =====================================================
-- 9. Grant permissions
-- =====================================================
GRANT EXECUTE ON FUNCTION generate_user_referral_code(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_new_referral_code(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION apply_referral_reward(TEXT, UUID, UUID, DECIMAL) TO authenticated;
GRANT EXECUTE ON FUNCTION get_my_referral_stats(UUID) TO authenticated;

-- =====================================================
-- Verification
-- =====================================================
SELECT '✅ New Referral System created!' as status;
SELECT 'Column: profiles.my_referral_code (auto-generated for all users)' as created;
SELECT 'Table: referral_usages' as created;
SELECT 'Functions: validate_new_referral_code, apply_referral_reward, get_my_referral_stats' as created;
SELECT 'Trigger: auto-generates code for new signups' as created;

-- Show sample codes
SELECT full_name, my_referral_code 
FROM public.profiles 
WHERE my_referral_code IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 10;

