-- =====================================================
-- FIX DELIVERY SYSTEM SQL SYNTAX ERRORS
-- =====================================================
-- This fixes malformed DROP POLICY statements
-- Run this BEFORE running create_delivery_system.sql
-- =====================================================

-- Drop all malformed policies first (if they exist)
DO $$
BEGIN
  -- Drop policies if tables exist
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_assignments') THEN
    DROP POLICY IF EXISTS "Riders can view their own assignments" ON public.delivery_assignments;
    DROP POLICY IF EXISTS "Riders can update their own assignments" ON public.delivery_assignments;
    DROP POLICY IF EXISTS "Customers can view assignments for their orders" ON public.delivery_assignments;
    DROP POLICY IF EXISTS "Cafes can view assignments for their orders" ON public.delivery_assignments;
    DROP POLICY IF EXISTS "Super admins can view all assignments" ON public.delivery_assignments;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_tracking') THEN
    DROP POLICY IF EXISTS "Riders can insert their own location updates" ON public.delivery_tracking;
    DROP POLICY IF EXISTS "Customers can view tracking for their orders" ON public.delivery_tracking;
    DROP POLICY IF EXISTS "Super admins can view all tracking" ON public.delivery_tracking;
  END IF;
END $$;

SELECT '✅ Syntax fix script ready. Now run create_delivery_system.sql' as status;


