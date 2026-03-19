-- Add RLS policies for Super Admin to manage menu_items
-- This allows super_admin users to create, update, and delete menu items for any cafe

-- 1. Drop existing restrictive policies if they exist (we'll keep public read)
DROP POLICY IF EXISTS "Super admin can manage all menu items" ON public.menu_items;
DROP POLICY IF EXISTS "Super admin can insert menu items" ON public.menu_items;
DROP POLICY IF EXISTS "Super admin can update menu items" ON public.menu_items;
DROP POLICY IF EXISTS "Super admin can delete menu items" ON public.menu_items;

-- 2. Allow super_admin to INSERT menu items for any cafe
CREATE POLICY "Super admin can insert menu items" ON public.menu_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 3. Allow super_admin to UPDATE menu items for any cafe
CREATE POLICY "Super admin can update menu items" ON public.menu_items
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

-- 4. Allow super_admin to DELETE menu items
CREATE POLICY "Super admin can delete menu items" ON public.menu_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 5. Allow super_admin to SELECT all menu items (including unavailable ones)
-- Note: Public read policies should already exist, but this ensures super_admin can see everything
CREATE POLICY "Super admin can view all menu items" ON public.menu_items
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



