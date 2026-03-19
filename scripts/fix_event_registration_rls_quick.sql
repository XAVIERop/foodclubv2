-- QUICK FIX: Allow anonymous users to register for events
-- Run this immediately in Supabase SQL Editor

-- First, check if table exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'event_registrations') THEN
    RAISE EXCEPTION 'Table event_registrations does not exist. Please run the main migration first: supabase/migrations/20250130000001_create_events_system.sql';
  END IF;
END $$;

-- Drop and recreate the INSERT policy to explicitly allow anonymous users
DROP POLICY IF EXISTS "Anyone can register for events" ON public.event_registrations;

CREATE POLICY "Anyone can register for events"
  ON public.event_registrations
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Verify the policy was created
SELECT 
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'event_registrations'
AND policyname = 'Anyone can register for events';

SELECT '✅ RLS policy fixed! Registration should work now.' as status;

