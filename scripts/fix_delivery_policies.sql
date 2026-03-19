-- =====================================================
-- FIX DELIVERY SYSTEM POLICIES
-- =====================================================
-- This script drops all existing policies and recreates them
-- Run this if you get "policy already exists" errors
-- 
-- IMPORTANT: Run create_delivery_system.sql FIRST to create tables!
-- =====================================================

-- Check if tables exist first
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_riders') THEN
    RAISE EXCEPTION 'Tables do not exist! Please run create_delivery_system.sql first to create the tables.';
  END IF;
END $$;

-- Drop all existing policies
DROP POLICY IF EXISTS "Riders can view their own profile" ON public.delivery_riders;
DROP POLICY IF EXISTS "Riders can update their own profile" ON public.delivery_riders;
DROP POLICY IF EXISTS "Riders can update their own location" ON public.delivery_riders;
DROP POLICY IF EXISTS "Super admins can view all riders" ON public.delivery_riders;
DROP POLICY IF EXISTS "Super admins can manage all riders" ON public.delivery_riders;

DROP POLICY IF EXISTS "Riders can view their own assignments" ON public.delivery_assignments;
DROP POLICY IF EXISTS "Riders can update their own assignments" ON public.delivery_assignments;
DROP POLICY IF EXISTS "Customers can view assignments for their orders" ON public.delivery_assignments;
DROP POLICY IF EXISTS "Cafes can view assignments for their orders" ON public.delivery_assignments;
DROP POLICY IF EXISTS "Super admins can view all assignments" ON public.delivery_assignments;

DROP POLICY IF EXISTS "Riders can insert their own location updates" ON public.delivery_tracking;
DROP POLICY IF EXISTS "Customers can view tracking for their orders" ON public.delivery_tracking;
DROP POLICY IF EXISTS "Super admins can view all tracking" ON public.delivery_tracking;

DROP POLICY IF EXISTS "Riders can view their own earnings" ON public.delivery_earnings;
DROP POLICY IF EXISTS "Super admins can view all earnings" ON public.delivery_earnings;

-- Now recreate all policies
-- Delivery Riders Policies
CREATE POLICY "Riders can view their own profile"
  ON public.delivery_riders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Riders can update their own profile"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Riders can update their own location"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Super admins can view all riders"
  ON public.delivery_riders FOR SELECT
  USING (public.is_super_admin());

CREATE POLICY "Super admins can manage all riders"
  ON public.delivery_riders FOR ALL
  USING (public.is_super_admin());

-- Delivery Assignments Policies
CREATE POLICY "Riders can view their own assignments"
  ON public.delivery_assignments FOR SELECT
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Riders can update their own assignments"
  ON public.delivery_assignments FOR UPDATE
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view assignments for their orders"
  ON public.delivery_assignments FOR SELECT
  USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Cafes can view assignments for their orders"
  ON public.delivery_assignments FOR SELECT
  USING (
    order_id IN (
      SELECT id FROM public.orders 
      WHERE cafe_id IN (
        SELECT cafe_id FROM public.cafe_staff WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Super admins can view all assignments"
  ON public.delivery_assignments FOR SELECT
  USING (public.is_super_admin());

-- Delivery Tracking Policies
CREATE POLICY "Riders can insert their own location updates"
  ON public.delivery_tracking FOR INSERT
  WITH CHECK (
    assignment_id IN (
      SELECT id FROM public.delivery_assignments
      WHERE rider_id IN (
        SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Customers can view tracking for their orders"
  ON public.delivery_tracking FOR SELECT
  USING (
    assignment_id IN (
      SELECT id FROM public.delivery_assignments
      WHERE order_id IN (
        SELECT id FROM public.orders WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Super admins can view all tracking"
  ON public.delivery_tracking FOR SELECT
  USING (public.is_super_admin());

-- Delivery Earnings Policies
CREATE POLICY "Riders can view their own earnings"
  ON public.delivery_earnings FOR SELECT
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

CREATE POLICY "Super admins can view all earnings"
  ON public.delivery_earnings FOR SELECT
  USING (public.is_super_admin());

SELECT '✅ All delivery system policies recreated successfully!' as status;

