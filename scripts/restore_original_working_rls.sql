-- =====================================================
-- RESTORE ORIGINAL WORKING RLS POLICIES
-- =====================================================
-- This restores the simple, working RLS policies from before
-- the performance "fixes" that caused recursion issues
-- Run this in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- STEP 1: DROP ALL EXISTING POLICIES (Clean Slate)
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

-- Drop ALL cafes policies
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'cafes' AND schemaname = 'public') 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.cafes', r.policyname);
    END LOOP;
END $$;

-- Drop ALL cafe_staff policies
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'cafe_staff' AND schemaname = 'public') 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.cafe_staff', r.policyname);
    END LOOP;
END $$;

-- Drop ALL orders policies (they might query cafe_staff/profiles causing recursion)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'orders' AND schemaname = 'public') 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.orders', r.policyname);
    END LOOP;
END $$;

-- Drop all policies that depend on is_super_admin() first
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Find and drop all policies that use is_super_admin()
    FOR r IN (
        SELECT schemaname, tablename, policyname 
        FROM pg_policies 
        WHERE qual::text LIKE '%is_super_admin%' 
           OR with_check::text LIKE '%is_super_admin%'
    ) 
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
            r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- Now drop the functions (they should have no dependencies now)
DROP FUNCTION IF EXISTS public.is_super_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_cafe_owner(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.can_rider_view_profile(UUID, UUID) CASCADE;

-- =====================================================
-- STEP 2: RESTORE ORIGINAL SIMPLE PROFILES POLICIES
-- =====================================================

-- Simple: Users can only see their own profile
CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

-- Simple: Users can update their own profile
CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Simple: Users can create their own profile
CREATE POLICY "Users can create their own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- =====================================================
-- STEP 3: RESTORE ORIGINAL SIMPLE CAFES POLICIES
-- =====================================================

-- Simple: Everyone can view cafes (public data)
CREATE POLICY "Cafes are viewable by everyone" ON public.cafes
    FOR SELECT USING (true);

-- Simple: Cafe owners can update (using cafe_staff table to avoid profiles recursion)
-- This avoids querying profiles table which causes recursion
CREATE POLICY "Cafe staff can manage cafes" ON public.cafes
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.cafe_staff cs
            WHERE cs.cafe_id = cafes.id
            AND cs.user_id = auth.uid()
            AND cs.is_active = true
        )
    );

-- Allow cafe staff to insert cafes (for admin functions)
CREATE POLICY "Cafe staff can insert cafes" ON public.cafes
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.cafe_staff cs
            WHERE cs.user_id = auth.uid()
            AND cs.is_active = true
            AND cs.role IN ('owner', 'manager')
        )
    );

-- =====================================================
-- STEP 4: RESTORE ORIGINAL SIMPLE CAFE_STAFF POLICIES
-- =====================================================
-- IMPORTANT: cafe_staff policies must NOT query cafe_staff itself
-- This causes infinite recursion. Use simple policies only.

-- Simple: Staff can view their own records
CREATE POLICY "Staff can view their own records" ON public.cafe_staff
    FOR SELECT USING (auth.uid() = user_id);

-- Simple: Staff can update their own records
CREATE POLICY "Staff can update their own records" ON public.cafe_staff
    FOR UPDATE USING (auth.uid() = user_id);

-- Allow all authenticated users to view cafe_staff (needed for menu queries)
-- This avoids recursion by not querying cafe_staff within the policy
CREATE POLICY "Authenticated users can view cafe staff" ON public.cafe_staff
    FOR SELECT TO authenticated USING (true);

-- =====================================================
-- STEP 5: RESTORE ORIGINAL SIMPLE ORDERS POLICIES
-- =====================================================
-- IMPORTANT: orders policies must use cafe_staff (which is now safe)
-- NOT profiles (which causes recursion)

-- Simple: Users can view their own orders
CREATE POLICY "Users can view their own orders" ON public.orders
    FOR SELECT USING (auth.uid() = user_id);

-- Simple: Users can create their own orders
CREATE POLICY "Users can create their own orders" ON public.orders
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Simple: Users can update their own orders
CREATE POLICY "Users can update their own orders" ON public.orders
    FOR UPDATE USING (auth.uid() = user_id);

-- Cafe staff can view orders for their cafe (using cafe_staff, not profiles)
CREATE POLICY "Cafe staff can view cafe orders" ON public.orders
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.cafe_staff cs
            WHERE cs.cafe_id = orders.cafe_id
            AND cs.user_id = auth.uid()
            AND cs.is_active = true
        )
    );

-- Cafe staff can update orders for their cafe
CREATE POLICY "Cafe staff can update cafe orders" ON public.orders
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.cafe_staff cs
            WHERE cs.cafe_id = orders.cafe_id
            AND cs.user_id = auth.uid()
            AND cs.is_active = true
        )
    );

-- =====================================================
-- STEP 6: VERIFY POLICIES
-- =====================================================

SELECT '✅ PROFILES POLICIES RESTORED' as status, policyname, cmd
FROM pg_policies WHERE tablename = 'profiles' ORDER BY policyname;

SELECT '✅ CAFES POLICIES RESTORED' as status, policyname, cmd
FROM pg_policies WHERE tablename = 'cafes' ORDER BY policyname;

SELECT '✅ CAFE_STAFF POLICIES RESTORED' as status, policyname, cmd
FROM pg_policies WHERE tablename = 'cafe_staff' ORDER BY policyname;

SELECT '✅ ORDERS POLICIES RESTORED' as status, policyname, cmd
FROM pg_policies WHERE tablename = 'orders' ORDER BY policyname;

-- Test that queries work
SELECT '✅ Test: Can query profiles' as test, COUNT(*) as count
FROM public.profiles WHERE id = auth.uid();

SELECT '✅ Test: Can query cafes' as test, COUNT(*) as count
FROM public.cafes LIMIT 1;

SELECT '✅ Test: Can query orders' as test, COUNT(*) as count
FROM public.orders LIMIT 1;

