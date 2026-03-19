-- Fix RLS policies for Super Admin to manage profiles (users)
-- This fixes the recursion issue by using a security definer function

-- 1. Drop the problematic policies
DROP POLICY IF EXISTS "Super admin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super admin can update all profiles" ON public.profiles;

-- 2. Create a security definer function to check if user is super_admin
-- This function bypasses RLS to avoid recursion
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'super_admin'
  );
END;
$$;

-- 3. Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- 4. Create the SELECT policy using the function
CREATE POLICY "Super admin can view all profiles" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    -- Users can always view their own profile
    auth.uid() = id
    OR
    -- Super admin can view all profiles (using function to avoid recursion)
    public.is_super_admin()
  );

-- 5. Create the UPDATE policy using the function
CREATE POLICY "Super admin can update all profiles" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    -- Users can always update their own profile
    auth.uid() = id
    OR
    -- Super admin can update all profiles (using function to avoid recursion)
    public.is_super_admin()
  )
  WITH CHECK (
    -- Users can always update their own profile
    auth.uid() = id
    OR
    -- Super admin can update all profiles (using function to avoid recursion)
    public.is_super_admin()
  );

-- Note: We don't allow super_admin to DELETE profiles as that would delete auth.users
-- Profile deletion should be handled through auth.users management in Supabase dashboard



