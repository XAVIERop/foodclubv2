-- =====================================================
-- ADD RLS POLICY FOR RIDERS TO VIEW ASSIGNED ORDERS
-- =====================================================
-- This allows delivery riders to view order details
-- for orders that are assigned to them
-- =====================================================

-- Add policy for riders to view orders assigned to them
CREATE POLICY "Riders can view assigned orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_assignments da
      JOIN public.delivery_riders dr ON da.rider_id = dr.id
      WHERE da.order_id = orders.id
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
WHERE tablename = 'orders'
  AND policyname = 'Riders can view assigned orders';

-- Also check if profiles RLS allows riders to view customer data
-- (needed for the nested user:profiles query)
SELECT 
  'Profiles RLS Check' as check_type,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'profiles'
  AND schemaname = 'public';

