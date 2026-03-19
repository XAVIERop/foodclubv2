-- =====================================================
-- EMERGENCY FIX FOR PROFILES RLS RECURSION
-- =====================================================
-- This script drops ALL profiles policies and recreates them cleanly
-- Run this in Supabase SQL Editor to fix the 500 errors
-- =====================================================

-- Step 1: Drop EVERY SINGLE profiles policy to start fresh
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public') 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', r.policyname);
    END LOOP;
END $$;

-- Step 2: Create SECURITY DEFINER function that bypasses RLS
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  result BOOLEAN;
BEGIN
  -- SECURITY DEFINER bypasses RLS, so this won't cause recursion
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'super_admin'
  ) INTO result;
  
  RETURN COALESCE(result, false);
END;
$$;

-- Step 3: Grant permissions
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon;

-- Step 4: Create minimal, non-recursive SELECT policy
-- Users can view their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Step 5: Create UPDATE policy (users can update their own profile)
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Step 6: Create INSERT policy (users can create their own profile)
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Step 7: Allow super admin to view all profiles (using function to avoid recursion)
CREATE POLICY "profiles_select_super_admin" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

-- Step 8: Allow super admin to update all profiles
CREATE POLICY "profiles_update_super_admin" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Step 9: Verify - List all profiles policies
SELECT 
  '✅ Profiles Policies Fixed' as status,
  policyname,
  cmd,
  qual as condition
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY policyname;

-- Step 10: Test that queries work
SELECT 
  'Test: Can query profiles' as test,
  COUNT(*) as profile_count
FROM public.profiles
WHERE id = auth.uid();



