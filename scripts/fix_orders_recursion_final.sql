-- =====================================================
-- FIX ORDERS RECURSION - FINAL SOLUTION
-- =====================================================
-- The issue: Orders RLS policy creates infinite recursion
-- Solution: Use a security definer function to bypass RLS
-- =====================================================

-- 1. Drop the problematic policy
DROP POLICY IF EXISTS "Riders can view assigned orders" ON public.orders;

-- 2. Create a security definer function that checks if a rider can view an order
-- This function runs with elevated privileges and can bypass RLS
CREATE OR REPLACE FUNCTION public.can_rider_view_order(
  p_order_id UUID,
  p_rider_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if the order is assigned to a rider with the given user_id
  RETURN EXISTS (
    SELECT 1 
    FROM public.delivery_assignments da
    JOIN public.delivery_riders dr ON da.rider_id = dr.id
    WHERE da.order_id = p_order_id
      AND dr.user_id = p_rider_user_id
  );
END;
$$;

-- 3. Create the orders policy using the function
-- This avoids recursion because the function runs with SECURITY DEFINER
CREATE POLICY "Riders can view assigned orders"
  ON public.orders FOR SELECT
  USING (
    public.can_rider_view_order(orders.id, auth.uid())
  );

-- 4. Grant execute permission
GRANT EXECUTE ON FUNCTION public.can_rider_view_order TO authenticated;

-- 5. Verify
SELECT 
  '✅ Orders Policy Fixed' as status,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'orders'
  AND policyname = 'Riders can view assigned orders';


