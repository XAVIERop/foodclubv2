-- =====================================================
-- FIX CAFE_STAFF INFINITE RECURSION FOR RIDERS
-- =====================================================
-- The issue: When riders query orders, it triggers cafe_staff RLS
-- which causes infinite recursion. This fixes it.
-- =====================================================

-- 1. Check current cafe_staff policies
SELECT 
  'Current Policies' as check_type,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'cafe_staff'
  AND schemaname = 'public';

-- 2. Drop all existing cafe_staff policies that might cause recursion
DROP POLICY IF EXISTS "cafe_staff_optimized_policy" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_simple_policy" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_owners_manage_staff" ON public.cafe_staff;
DROP POLICY IF EXISTS "Cafe staff can view their own records" ON public.cafe_staff;
DROP POLICY IF EXISTS "Cafe staff can update their own records" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_select" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_update" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_insert" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_delete" ON public.cafe_staff;
DROP POLICY IF EXISTS "users_view_own_cafe_staff" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_own_records" ON public.cafe_staff;
DROP POLICY IF EXISTS "cafe_staff_system_access" ON public.cafe_staff;

-- 3. Create simple, non-recursive policies
-- Staff can view their own records (direct check, no subqueries)
CREATE POLICY "cafe_staff_view_own" ON public.cafe_staff
  FOR SELECT
  USING (auth.uid() = user_id);

-- Staff can update their own records
CREATE POLICY "cafe_staff_update_own" ON public.cafe_staff
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow public read access (riders don't need to write, just read)
-- This prevents recursion when riders query orders
CREATE POLICY "cafe_staff_public_read" ON public.cafe_staff
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- 4. Verify policies
SELECT 
  '✅ Policies Fixed' as status,
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE tablename = 'cafe_staff'
  AND schemaname = 'public'
ORDER BY policyname;

