-- Add RLS policies for Super Admin to manage subscription_history
-- This allows super_admin users to create, update, and delete subscription payment records

-- 1. Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "Super admin can manage subscription history" ON public.subscription_history;
DROP POLICY IF EXISTS "Super admin can insert subscription history" ON public.subscription_history;
DROP POLICY IF EXISTS "Super admin can update subscription history" ON public.subscription_history;
DROP POLICY IF EXISTS "Super admin can delete subscription history" ON public.subscription_history;
DROP POLICY IF EXISTS "Super admin can view subscription history" ON public.subscription_history;

-- 2. Allow super_admin to INSERT subscription payment records
CREATE POLICY "Super admin can insert subscription history" ON public.subscription_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 3. Allow super_admin to UPDATE subscription payment records
CREATE POLICY "Super admin can update subscription history" ON public.subscription_history
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 4. Allow super_admin to DELETE subscription payment records
CREATE POLICY "Super admin can delete subscription history" ON public.subscription_history
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 5. Allow super_admin to SELECT all subscription payment records
CREATE POLICY "Super admin can view subscription history" ON public.subscription_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
    OR
    -- Also allow cafe owners to view their own cafe's payment history
    EXISTS (
      SELECT 1 FROM public.cafes
      JOIN public.profiles ON profiles.cafe_id = cafes.id
      WHERE cafes.id = subscription_history.cafe_id
      AND profiles.id = auth.uid()
      AND profiles.user_type = 'cafe_owner'
    )
  );




