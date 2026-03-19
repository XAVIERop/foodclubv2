-- Add RLS policies for Super Admin to manage cafes
-- This allows super_admin users to create, update, and delete cafes

-- 1. Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "Cafe owners can insert cafes" ON public.cafes;
DROP POLICY IF EXISTS "Cafe owners can update their cafe" ON public.cafes;
DROP POLICY IF EXISTS "Super admin can manage all cafes" ON public.cafes;

-- 2. Allow super_admin to INSERT cafes
CREATE POLICY "Super admin can insert cafes" ON public.cafes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 3. Allow super_admin to UPDATE all cafes
CREATE POLICY "Super admin can update all cafes" ON public.cafes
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

-- 4. Allow super_admin to DELETE cafes
CREATE POLICY "Super admin can delete cafes" ON public.cafes
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 5. Allow super_admin to SELECT all cafes (if not already allowed)
-- Note: This might already be covered by "Cafes are viewable by everyone" policy
-- But let's add a specific one for super_admin to ensure access
CREATE POLICY "Super admin can view all cafes" ON public.cafes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
    OR true  -- Also allow public read (existing behavior)
  );

-- 6. Also allow cafe owners to update their own cafe (keep existing functionality)
CREATE POLICY "Cafe owners can update their cafe" ON public.cafes
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'cafe_owner'
      AND profiles.cafe_id = cafes.id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'cafe_owner'
      AND profiles.cafe_id = cafes.id
    )
  );



