-- =====================================================
-- COMPLETE FIX FOR PROFILES RLS RECURSION
-- =====================================================
-- This fixes ALL profiles table RLS policies that cause infinite recursion
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Drop ALL problematic profiles policies that query profiles table
DROP POLICY IF EXISTS "Super admin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super admin can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Riders can view customer profiles for assigned orders" ON public.profiles;
DROP POLICY IF EXISTS "profiles_simple_access" ON public.profiles;
DROP POLICY IF EXISTS "Riders can view customer profiles for assigned orders" ON public.profiles;

-- Step 2: Create a SECURITY DEFINER function that uses auth.jwt() to check user_type
-- This avoids querying profiles table entirely
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  user_type_val TEXT;
BEGIN
  -- Use auth.jwt() to get user metadata without querying profiles table
  -- This bypasses RLS completely
  SELECT (auth.jwt() ->> 'user_metadata')::jsonb ->> 'user_type' INTO user_type_val;
  
  -- Fallback: if not in metadata, check directly but with SECURITY DEFINER
  -- This will bypass RLS
  IF user_type_val IS NULL THEN
    SELECT p.user_type INTO user_type_val
    FROM public.profiles p
    WHERE p.id = auth.uid()
    LIMIT 1;
  END IF;
  
  RETURN user_type_val = 'super_admin';
END;
$$;

-- Step 3: Grant execute permission
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon;

-- Step 4: Create simple, non-recursive SELECT policy
-- Users can view their own profile OR if they're super admin
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR
    public.is_super_admin()
  );

-- Step 5: Create simple, non-recursive UPDATE policy  
CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id
    OR
    public.is_super_admin()
  )
  WITH CHECK (
    auth.uid() = id
    OR
    public.is_super_admin()
  );

-- Step 6: Create INSERT policy (users can create their own profile)
CREATE POLICY "profiles_insert_policy" ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Step 7: Verify the policies
SELECT 
  '✅ Profiles Policies Fixed' as status,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY policyname;

-- Step 8: Test the function (should return false for non-super-admin users)
SELECT 
  'Function created successfully' as status,
  public.is_super_admin() as is_super_admin_check;



