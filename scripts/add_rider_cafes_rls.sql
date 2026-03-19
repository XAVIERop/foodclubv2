-- =====================================================
-- ADD RLS POLICY FOR RIDERS TO VIEW CAFE DATA
-- =====================================================
-- This allows delivery riders to view cafe information
-- for orders that are assigned to them
-- =====================================================

-- Check current cafes RLS policies
SELECT 
  'Current Cafes RLS' as check_type,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'cafes'
  AND schemaname = 'public';

-- Add policy for riders to view cafes for assigned orders
-- (Most likely cafes table doesn't have RLS enabled, but let's check)
DO $$
BEGIN
  -- Check if RLS is enabled on cafes
  IF EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'cafes'
    AND rowsecurity = true
  ) THEN
    -- RLS is enabled, add policy
    CREATE POLICY IF NOT EXISTS "Riders can view cafes for assigned orders"
      ON public.cafes FOR SELECT
      USING (
        EXISTS (
          SELECT 1 
          FROM public.orders o
          JOIN public.delivery_assignments da ON da.order_id = o.id
          JOIN public.delivery_riders dr ON da.rider_id = dr.id
          WHERE o.cafe_id = cafes.id
            AND dr.user_id = auth.uid()
        )
      );
    
    RAISE NOTICE 'RLS is enabled on cafes table, policy created';
  ELSE
    RAISE NOTICE 'RLS is not enabled on cafes table, no policy needed';
  END IF;
END $$;

-- Verify cafes table RLS status
SELECT 
  'Cafes RLS Status' as check_type,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'cafes';

