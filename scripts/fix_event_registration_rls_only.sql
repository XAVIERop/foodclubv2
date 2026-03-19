-- Quick fix: Only fix the RLS policy for event_registrations
-- Run this in Supabase SQL Editor

-- Drop the existing policy (this will work even if it doesn't exist)
DROP POLICY IF EXISTS "Anyone can register for events" ON public.event_registrations;

-- Recreate the policy with explicit permissions for both authenticated and anon
CREATE POLICY "Anyone can register for events"
  ON public.event_registrations
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Verify the policy was created correctly
SELECT 
  tablename,
  policyname,
  cmd,
  roles,
  with_check
FROM pg_policies
WHERE tablename = 'event_registrations'
  AND policyname = 'Anyone can register for events';

SELECT '✅ RLS policy fixed! Registration should work now.' as status;





