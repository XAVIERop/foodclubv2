-- Add RLS policies for Super Admin to view all orders
-- This ensures super_admin can see all orders for analytics

-- 1. Drop existing restrictive policies if they exist (we'll keep user/cafe staff policies)
DROP POLICY IF EXISTS "Super admin can view all orders" ON public.orders;

-- 2. Allow super_admin to SELECT all orders
CREATE POLICY "Super admin can view all orders" ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    -- Users can always view their own orders
    auth.uid() = user_id
    OR
    -- Cafe staff can view their cafe's orders (existing behavior)
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.cafe_id = orders.cafe_id
      AND cs.user_id = auth.uid()
      AND cs.is_active = true
    )
    OR
    -- Super admin can view all orders
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 3. Also allow super_admin to view order_items for analytics
DROP POLICY IF EXISTS "Super admin can view all order items" ON public.order_items;

CREATE POLICY "Super admin can view all order items" ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    -- Users can view their own order items
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
      AND o.user_id = auth.uid()
    )
    OR
    -- Cafe staff can view their cafe's order items (existing behavior)
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.cafe_staff cs ON cs.cafe_id = o.cafe_id
      WHERE o.id = order_items.order_id
      AND cs.user_id = auth.uid()
      AND cs.is_active = true
    )
    OR
    -- Super admin can view all order items
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- Success message
SELECT '✅ Super Admin Orders RLS Policies Added!' as status;



