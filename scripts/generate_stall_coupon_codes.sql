-- =====================================================
-- 🎟️ GENERATE STALL EVENT COUPON CODES
-- =====================================================
-- This script generates random 5-6 letter coupon codes
-- with 5%, 10%, and 20% discounts for off-campus cafes only
-- Each code can be redeemed only once
-- =====================================================
-- 
-- IMPORTANT: Run scripts/create_coupons_table.sql FIRST if the coupons table doesn't exist!
-- =====================================================

-- First, ensure coupons table exists (if not, this will fail - run create_coupons_table.sql first)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'coupons') THEN
    RAISE EXCEPTION 'Coupons table does not exist! Please run scripts/create_coupons_table.sql first.';
  END IF;
END $$;

-- Add location_scope column to coupons table if it doesn't exist
ALTER TABLE public.coupons
ADD COLUMN IF NOT EXISTS location_scope TEXT CHECK (location_scope IN ('ghs', 'off_campus', 'all'));

-- Add index for location_scope
CREATE INDEX IF NOT EXISTS idx_coupons_location_scope ON public.coupons(location_scope) WHERE is_active = true;

-- Function to generate random coupon code (5-6 letters, uppercase)
CREATE OR REPLACE FUNCTION generate_random_code(length INTEGER DEFAULT 6)
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ'; -- Removed I, O to avoid confusion
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..length LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to check if code already exists
CREATE OR REPLACE FUNCTION code_exists(p_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.coupons WHERE UPPER(code) = UPPER(p_code));
END;
$$ LANGUAGE plpgsql;

-- Function to increment coupon usage (for atomic updates)
CREATE OR REPLACE FUNCTION increment_coupon_usage(p_coupon_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.coupons
  SET used_count = used_count + 1,
      updated_at = NOW()
  WHERE id = p_coupon_id
    AND (usage_limit IS NULL OR used_count < usage_limit);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Generate and insert coupon codes
DO $$
DECLARE
  v_code TEXT;
  v_discount_type TEXT := 'percentage';
  v_discount_value DECIMAL(10,2);
  v_name TEXT;
  v_description TEXT;
  v_codes_generated INTEGER := 0;
  v_attempts INTEGER;
  v_max_attempts INTEGER := 100;
BEGIN
  -- Generate 5% discount codes (20 codes)
  FOR i IN 1..20 LOOP
    v_attempts := 0;
    LOOP
      v_code := generate_random_code(5 + (random() * 2)::INTEGER); -- 5 or 6 characters
      EXIT WHEN NOT code_exists(v_code) OR v_attempts >= v_max_attempts;
      v_attempts := v_attempts + 1;
    END LOOP;
    
    IF NOT code_exists(v_code) THEN
      v_discount_value := 5.00;
      v_name := 'Stall Event - 5% Off';
      v_description := 'Special 5% discount from stall event - Off-campus cafes only';
      
      INSERT INTO public.coupons (
        code,
        name,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount,
        is_active,
        valid_from,
        valid_until,
        usage_limit,
        used_count,
        location_scope
      ) VALUES (
        v_code,
        v_name,
        v_description,
        v_discount_type,
        v_discount_value,
        0, -- No minimum order
        NULL, -- No max discount cap
        true,
        NOW(),
        NOW() + INTERVAL '90 days', -- Valid for 90 days
        1, -- One-time use only
        0,
        'off_campus' -- Off-campus cafes only
      );
      v_codes_generated := v_codes_generated + 1;
    END IF;
  END LOOP;
  
  -- Generate 10% discount codes (15 codes)
  FOR i IN 1..15 LOOP
    v_attempts := 0;
    LOOP
      v_code := generate_random_code(5 + (random() * 2)::INTEGER);
      EXIT WHEN NOT code_exists(v_code) OR v_attempts >= v_max_attempts;
      v_attempts := v_attempts + 1;
    END LOOP;
    
    IF NOT code_exists(v_code) THEN
      v_discount_value := 10.00;
      v_name := 'Stall Event - 10% Off';
      v_description := 'Special 10% discount from stall event - Off-campus cafes only';
      
      INSERT INTO public.coupons (
        code,
        name,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount,
        is_active,
        valid_from,
        valid_until,
        usage_limit,
        used_count,
        location_scope
      ) VALUES (
        v_code,
        v_name,
        v_description,
        v_discount_type,
        v_discount_value,
        0,
        NULL,
        true,
        NOW(),
        NOW() + INTERVAL '90 days',
        1,
        0,
        'off_campus'
      );
      v_codes_generated := v_codes_generated + 1;
    END IF;
  END LOOP;
  
  -- Generate 20% discount codes (10 codes)
  FOR i IN 1..10 LOOP
    v_attempts := 0;
    LOOP
      v_code := generate_random_code(5 + (random() * 2)::INTEGER);
      EXIT WHEN NOT code_exists(v_code) OR v_attempts >= v_max_attempts;
      v_attempts := v_attempts + 1;
    END LOOP;
    
    IF NOT code_exists(v_code) THEN
      v_discount_value := 20.00;
      v_name := 'Stall Event - 20% Off';
      v_description := 'Special 20% discount from stall event - Off-campus cafes only';
      
      INSERT INTO public.coupons (
        code,
        name,
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount,
        is_active,
        valid_from,
        valid_until,
        usage_limit,
        used_count,
        location_scope
      ) VALUES (
        v_code,
        v_name,
        v_description,
        v_discount_type,
        v_discount_value,
        0,
        NULL,
        true,
        NOW(),
        NOW() + INTERVAL '90 days',
        1,
        0,
        'off_campus'
      );
      v_codes_generated := v_codes_generated + 1;
    END IF;
  END LOOP;
  
  RAISE NOTICE 'Generated % coupon codes successfully!', v_codes_generated;
END $$;

-- Display all generated codes grouped by discount percentage
SELECT 
  discount_value as discount_percentage,
  COUNT(*) as total_codes,
  STRING_AGG(code, ', ' ORDER BY code) as codes
FROM public.coupons
WHERE name LIKE 'Stall Event%'
  AND location_scope = 'off_campus'
  AND is_active = true
GROUP BY discount_value
ORDER BY discount_value DESC;

-- Show summary
SELECT 
  'Total codes generated: ' || COUNT(*)::TEXT as summary
FROM public.coupons
WHERE name LIKE 'Stall Event%'
  AND location_scope = 'off_campus'
  AND is_active = true;

SELECT '✅ Stall event coupon codes generated successfully!' as status;

