-- =====================================================
-- FIX PROFILES RECURSION - FINAL SOLUTION
-- =====================================================
-- The issue: Profiles RLS policy creates infinite recursion
-- Solution: Use a security definer function to bypass RLS
-- =====================================================

-- 1. Drop the problematic policy
DROP POLICY IF EXISTS "Riders can view customer profiles for assigned orders" ON public.profiles;

-- 2. Create a security definer function that checks if a rider can view a profile
-- This function runs with elevated privileges and can bypass RLS
CREATE OR REPLACE FUNCTION public.can_rider_view_profile(
  p_profile_id UUID,
  p_rider_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if the profile belongs to a user who has an order
  -- assigned to a rider with the given user_id
  RETURN EXISTS (
    SELECT 1 
    FROM public.orders o
    JOIN public.delivery_assignments da ON da.order_id = o.id
    JOIN public.delivery_riders dr ON da.rider_id = dr.id
    WHERE o.user_id = p_profile_id
      AND dr.user_id = p_rider_user_id
  );
END;
$$;

-- 3. Create the profiles policy using the function
-- This avoids recursion because the function runs with SECURITY DEFINER
CREATE POLICY "Riders can view customer profiles for assigned orders"
  ON public.profiles FOR SELECT
  USING (
    public.can_rider_view_profile(profiles.id, auth.uid())
  );

-- 4. Grant execute permission
GRANT EXECUTE ON FUNCTION public.can_rider_view_profile TO authenticated;

-- 5. Verify
SELECT 
  '✅ Profiles Policy Fixed' as status,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'profiles'
  AND policyname = 'Riders can view customer profiles for assigned orders';

