-- =====================================================
-- ADD RLS POLICY FOR RIDERS TO VIEW CUSTOMER PROFILES
-- =====================================================
-- This allows delivery riders to view customer profile data
-- for orders that are assigned to them
-- =====================================================

-- Add policy for riders to view customer profiles for assigned orders
CREATE POLICY "Riders can view customer profiles for assigned orders"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.orders o
      JOIN public.delivery_assignments da ON da.order_id = o.id
      JOIN public.delivery_riders dr ON da.rider_id = dr.id
      WHERE o.user_id = profiles.id
        AND dr.user_id = auth.uid()
    )
  );

-- Verify the policy was created
SELECT 
  'Policy Added' as status,
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'profiles'
  AND policyname = 'Riders can view customer profiles for assigned orders';

