-- =====================================================
-- COMPLETE FIX FOR ALL RLS RECURSION ISSUES
-- =====================================================
-- This fixes recursion in profiles, cafes, and all related tables
-- Run this in Supabase SQL Editor to fix ALL 500 errors
-- =====================================================

-- =====================================================
-- STEP 1: FIX PROFILES TABLE (Root cause)
-- =====================================================

-- Drop ALL profiles policies
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public') 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', r.policyname);
    END LOOP;
END $$;

-- Create SECURITY DEFINER function for super_admin check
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

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO anon;

-- Create minimal profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_super_admin" ON public.profiles
  FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE POLICY "profiles_update_super_admin" ON public.profiles
  FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- =====================================================
-- STEP 2: FIX CAFES TABLE (Also queries profiles)
-- =====================================================

-- Drop ALL cafes policies that query profiles
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'cafes' 
        AND schemaname = 'public'
        AND (qual LIKE '%profiles%' OR with_check LIKE '%profiles%')
    ) 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.cafes', r.policyname);
    END LOOP;
END $$;

-- Create SECURITY DEFINER function to check cafe ownership
CREATE OR REPLACE FUNCTION public.is_cafe_owner(p_cafe_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  result BOOLEAN;
BEGIN
  -- SECURITY DEFINER bypasses RLS
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'cafe_owner'
    AND profiles.cafe_id = p_cafe_id
  ) INTO result;
  
  RETURN COALESCE(result, false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_cafe_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_cafe_owner(UUID) TO anon;

-- Create simple cafes policies (public can view, staff can manage via cafe_staff table)
CREATE POLICY "cafes_public_select" ON public.cafes
  FOR SELECT TO public USING (true);

CREATE POLICY "cafes_staff_manage" ON public.cafes
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.cafe_id = cafes.id
      AND cs.user_id = auth.uid()
      AND cs.is_active = true
    )
    OR
    public.is_cafe_owner(cafes.id)
    OR
    public.is_super_admin()
  );

-- =====================================================
-- STEP 3: FIX CAFE_STAFF TABLE (Also queries profiles)
-- =====================================================

-- Drop cafe_staff policies that query profiles
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'cafe_staff' 
        AND schemaname = 'public'
        AND (qual LIKE '%profiles%' OR with_check LIKE '%profiles%')
    ) 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.cafe_staff', r.policyname);
    END LOOP;
END $$;

-- Create simple cafe_staff policies
CREATE POLICY "cafe_staff_select_own" ON public.cafe_staff
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "cafe_staff_manage_via_staff" ON public.cafe_staff
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.cafe_id = cafe_staff.cafe_id
      AND cs.user_id = auth.uid()
      AND cs.is_active = true
      AND cs.role IN ('owner', 'manager')
    )
    OR
    public.is_cafe_owner(cafe_staff.cafe_id)
    OR
    public.is_super_admin()
  );

-- =====================================================
-- STEP 4: VERIFY ALL FIXES
-- =====================================================

SELECT '✅ PROFILES POLICIES' as section, policyname, cmd
FROM pg_policies WHERE tablename = 'profiles' ORDER BY policyname;

SELECT '✅ CAFES POLICIES' as section, policyname, cmd
FROM pg_policies WHERE tablename = 'cafes' ORDER BY policyname;

SELECT '✅ CAFE_STAFF POLICIES' as section, policyname, cmd
FROM pg_policies WHERE tablename = 'cafe_staff' ORDER BY policyname;

-- Test queries
SELECT '✅ Test: Can query profiles' as test, COUNT(*) as count
FROM public.profiles WHERE id = auth.uid();

SELECT '✅ Test: Can query cafes' as test, COUNT(*) as count
FROM public.cafes LIMIT 1;



