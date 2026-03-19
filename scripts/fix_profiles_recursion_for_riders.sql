-- =====================================================
-- FIX PROFILES INFINITE RECURSION FOR RIDERS
-- =====================================================
-- The issue: The profiles RLS policy we created causes recursion
-- when checking delivery_riders.user_id. This fixes it.
-- =====================================================

-- 1. Drop the problematic profiles policy
DROP POLICY IF EXISTS "Riders can view customer profiles for assigned orders" ON public.profiles;

-- 2. Create a simpler policy that avoids recursion
-- We rely on delivery_assignments RLS to ensure security
-- This policy just checks if the profile belongs to an order with an assignment
-- The delivery_assignments RLS will ensure only the assigned rider can see it
CREATE POLICY "Riders can view customer profiles for assigned orders"
  ON public.profiles FOR SELECT
  USING (
    -- Simply check if this profile has an order with a delivery assignment
    -- The delivery_assignments RLS will handle the rider check
    EXISTS (
      SELECT 1 
      FROM public.orders o
      JOIN public.delivery_assignments da ON da.order_id = o.id
      WHERE o.user_id = profiles.id
    )
  );

-- 3. Verify the policy
SELECT 
  '✅ Profiles Policy Fixed' as status,
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'profiles'
  AND policyname = 'Riders can view customer profiles for assigned orders';

