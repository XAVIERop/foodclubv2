-- Add RLS policies for Super Admin to manage profiles (users)
-- This allows super_admin users to view, update, and manage all user profiles

-- 1. Drop existing restrictive policies if they exist (we'll keep user's own profile access)
DROP POLICY IF EXISTS "Super admin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super admin can update all profiles" ON public.profiles;

-- 2. Allow super_admin to SELECT all profiles
-- Note: This is in addition to existing "Users can view their own profile" policy
CREATE POLICY "Super admin can view all profiles" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    -- Users can always view their own profile
    auth.uid() = id
    OR
    -- Super admin can view all profiles
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- 3. Allow super_admin to UPDATE all profiles
-- Note: This is in addition to existing "Users can update their own profile" policy
CREATE POLICY "Super admin can update all profiles" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    -- Users can always update their own profile
    auth.uid() = id
    OR
    -- Super admin can update all profiles
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  )
  WITH CHECK (
    -- Users can always update their own profile
    auth.uid() = id
    OR
    -- Super admin can update all profiles
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type = 'super_admin'
    )
  );

-- Note: We don't allow super_admin to DELETE profiles as that would delete auth.users
-- Profile deletion should be handled through auth.users management in Supabase dashboard



