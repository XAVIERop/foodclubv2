-- =====================================================
-- FIX ASSIGNMENT RLS POLICY
-- =====================================================
-- The current RLS policy might be too restrictive
-- This creates a simpler, more direct policy
-- =====================================================

-- Drop existing policy
DROP POLICY IF EXISTS "Riders can view their own assignments" ON public.delivery_assignments;

-- Create a simpler, more direct policy
-- This checks if the assignment's rider_id belongs to a rider whose user_id matches auth.uid()
-- Using EXISTS is more reliable than IN subquery for RLS
CREATE POLICY "Riders can view their own assignments"
  ON public.delivery_assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_riders
      WHERE delivery_riders.id = delivery_assignments.rider_id
        AND delivery_riders.user_id = auth.uid()
    )
  );

-- Also fix the UPDATE policy
DROP POLICY IF EXISTS "Riders can update their own assignments" ON public.delivery_assignments;

CREATE POLICY "Riders can update their own assignments"
  ON public.delivery_assignments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 
      FROM public.delivery_riders
      WHERE delivery_riders.id = delivery_assignments.rider_id
        AND delivery_riders.user_id = auth.uid()
    )
  );

-- Verify the policy
SELECT 
  'Policy Fixed' as status,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'delivery_assignments'
  AND policyname LIKE '%Riders can%';

