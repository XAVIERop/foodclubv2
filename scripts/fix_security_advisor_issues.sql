-- Fix Security Advisor Issues
-- This script addresses all security warnings from Supabase Security Advisor
-- 1. Enable RLS on subscription_history (policies already exist)
-- 2. Enable RLS on referral_codes, team_member_performance, referral_usage_tracking, daily_order_counters
-- 3. Create RLS policies for these tables (super_admin only access)
-- 4. Review order_cancellation_details view

-- ═══════════════════════════════════════════════════════════
-- PART 1: Enable RLS on subscription_history
-- ═══════════════════════════════════════════════════════════

-- Enable RLS on subscription_history (policies already exist from add_super_admin_subscription_rls.sql)
ALTER TABLE public.subscription_history ENABLE ROW LEVEL SECURITY;

-- ═══════════════════════════════════════════════════════════
-- PART 2: Enable RLS and create policies for referral_codes
-- ═══════════════════════════════════════════════════════════

-- Enable RLS
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Super admin can manage referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Super admin can view referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Super admin can insert referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Super admin can update referral codes" ON public.referral_codes;
DROP POLICY IF EXISTS "Super admin can delete referral codes" ON public.referral_codes;

-- Ensure is_super_admin() function exists (from fix_super_admin_profiles_rls.sql)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'super_admin'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- Create policies for referral_codes (super_admin only)
CREATE POLICY "Super admin can view referral codes" ON public.referral_codes
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admin can insert referral codes" ON public.referral_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can update referral codes" ON public.referral_codes
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can delete referral codes" ON public.referral_codes
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════
-- PART 3: Enable RLS and create policies for team_member_performance
-- ═══════════════════════════════════════════════════════════

-- Enable RLS
ALTER TABLE public.team_member_performance ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Super admin can manage team member performance" ON public.team_member_performance;
DROP POLICY IF EXISTS "Super admin can view team member performance" ON public.team_member_performance;
DROP POLICY IF EXISTS "Super admin can insert team member performance" ON public.team_member_performance;
DROP POLICY IF EXISTS "Super admin can update team member performance" ON public.team_member_performance;
DROP POLICY IF EXISTS "Super admin can delete team member performance" ON public.team_member_performance;

-- Create policies for team_member_performance (super_admin only)
CREATE POLICY "Super admin can view team member performance" ON public.team_member_performance
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admin can insert team member performance" ON public.team_member_performance
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can update team member performance" ON public.team_member_performance
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can delete team member performance" ON public.team_member_performance
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════
-- PART 4: Enable RLS and create policies for referral_usage_tracking
-- ═══════════════════════════════════════════════════════════

-- Enable RLS
ALTER TABLE public.referral_usage_tracking ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Super admin can manage referral usage tracking" ON public.referral_usage_tracking;
DROP POLICY IF EXISTS "Super admin can view referral usage tracking" ON public.referral_usage_tracking;
DROP POLICY IF EXISTS "Super admin can insert referral usage tracking" ON public.referral_usage_tracking;
DROP POLICY IF EXISTS "Super admin can update referral usage tracking" ON public.referral_usage_tracking;
DROP POLICY IF EXISTS "Super admin can delete referral usage tracking" ON public.referral_usage_tracking;

-- Create policies for referral_usage_tracking (super_admin only)
CREATE POLICY "Super admin can view referral usage tracking" ON public.referral_usage_tracking
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admin can insert referral usage tracking" ON public.referral_usage_tracking
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can update referral usage tracking" ON public.referral_usage_tracking
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can delete referral usage tracking" ON public.referral_usage_tracking
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════
-- PART 5: Enable RLS and create policies for daily_order_counters
-- ═══════════════════════════════════════════════════════════

-- Enable RLS
ALTER TABLE public.daily_order_counters ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Super admin can manage daily order counters" ON public.daily_order_counters;
DROP POLICY IF EXISTS "Super admin can view daily order counters" ON public.daily_order_counters;
DROP POLICY IF EXISTS "Super admin can insert daily order counters" ON public.daily_order_counters;
DROP POLICY IF EXISTS "Super admin can update daily order counters" ON public.daily_order_counters;
DROP POLICY IF EXISTS "Super admin can delete daily order counters" ON public.daily_order_counters;
DROP POLICY IF EXISTS "Functions can access daily order counters" ON public.daily_order_counters;

-- Note: This table is used by generate_daily_order_number() function for order numbering.
-- The function needs to be SECURITY DEFINER to bypass RLS, or we need to allow the function to access it.
-- Let's make the function SECURITY DEFINER so it can access the table for order creation.

-- First, update the function to be SECURITY DEFINER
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
  
  -- Use INSERT ... ON CONFLICT to atomically get/increment counter
  -- This ensures only one transaction can increment at a time
  INSERT INTO public.daily_order_counters (cafe_id, order_date, current_counter)
  VALUES (p_cafe_id, today_date, 1)
  ON CONFLICT (cafe_id, order_date) 
  DO UPDATE SET 
    current_counter = daily_order_counters.current_counter + 1,
    updated_at = now()
  RETURNING daily_order_counters.current_counter INTO current_counter;
  
  -- Generate order number with 6-digit padding
  final_order_number := cafe_prefix || LPAD(current_counter::TEXT, 6, '0');
  
  -- Verify uniqueness (should never fail with this approach, but safety check)
  IF EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.order_number = final_order_number
  ) THEN
    -- This should never happen, but if it does, try again with a higher number
    UPDATE public.daily_order_counters
    SET current_counter = daily_order_counters.current_counter + 1
    WHERE cafe_id = p_cafe_id AND order_date = today_date
    RETURNING daily_order_counters.current_counter INTO current_counter;
    
    final_order_number := cafe_prefix || LPAD(current_counter::TEXT, 6, '0');
  END IF;
  
  RETURN final_order_number;
END;
$$;

-- Now create policies for daily_order_counters (super_admin only for manual access)
-- The function can access it via SECURITY DEFINER
CREATE POLICY "Super admin can view daily order counters" ON public.daily_order_counters
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admin can insert daily order counters" ON public.daily_order_counters
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can update daily order counters" ON public.daily_order_counters
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can delete daily order counters" ON public.daily_order_counters
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- ═══════════════════════════════════════════════════════════
-- PART 6: Review order_cancellation_details view
-- ═══════════════════════════════════════════════════════════

-- Check if the view exists and drop it if it's not needed
-- If it's needed, we should recreate it without SECURITY DEFINER
-- For now, we'll just document it - you can manually review and decide

-- To check the view definition, run:
-- SELECT pg_get_viewdef('public.order_cancellation_details', true);

-- If you want to remove SECURITY DEFINER, you would need to:
-- DROP VIEW IF EXISTS public.order_cancellation_details;
-- CREATE VIEW public.order_cancellation_details AS ... (without SECURITY DEFINER)

-- For now, we'll leave it as-is since you said "idk about that"
-- You can review it later and decide if it needs to be changed

-- ═══════════════════════════════════════════════════════════
-- VERIFICATION
-- ═══════════════════════════════════════════════════════════

-- Verify RLS is enabled on all tables
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables t
LEFT JOIN pg_class c ON c.relname = t.tablename
WHERE schemaname = 'public'
AND tablename IN (
    'subscription_history',
    'referral_codes',
    'team_member_performance',
    'referral_usage_tracking',
    'daily_order_counters'
)
ORDER BY tablename;

SELECT '✅ Security fixes applied! All tables now have RLS enabled with super_admin-only policies.' as status;

