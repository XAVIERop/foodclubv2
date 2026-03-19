-- Complete fix for event registration system
-- Run this in Supabase SQL Editor

-- Step 1: Create tables if they don't exist
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  event_time TIME,
  location TEXT,
  capacity INTEGER,
  registration_deadline TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_registration_open BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  accommodation_type TEXT NOT NULL CHECK (accommodation_type IN ('hosteller', 'day_scholar')),
  registration_status TEXT NOT NULL DEFAULT 'registered' CHECK (registration_status IN ('registered', 'confirmed', 'cancelled', 'attended')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_email_per_event UNIQUE (event_id, email)
);

-- Step 2: Create indexes
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id ON public.event_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_email ON public.event_registrations(email);
CREATE INDEX IF NOT EXISTS idx_events_is_active ON public.events(is_active);
CREATE INDEX IF NOT EXISTS idx_events_is_registration_open ON public.events(is_registration_open);

-- Step 3: Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Step 4: Drop ALL existing policies to start fresh
DROP POLICY IF EXISTS "Anyone can view active events" ON public.events;
DROP POLICY IF EXISTS "Admins can manage events" ON public.events;
DROP POLICY IF EXISTS "Anyone can register for events" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can view their own registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can manage registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can update registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can delete registrations" ON public.event_registrations;

-- Step 5: Recreate RLS policies for events
CREATE POLICY "Anyone can view active events"
  ON public.events
  FOR SELECT
  TO authenticated, anon
  USING (is_active = true);

CREATE POLICY "Admins can manage events"
  ON public.events
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

-- Step 6: Recreate RLS policies for event_registrations
-- CRITICAL: This policy must allow both authenticated AND anon users
-- Drop first to avoid conflicts
DROP POLICY IF EXISTS "Anyone can register for events" ON public.event_registrations;

CREATE POLICY "Anyone can register for events"
  ON public.event_registrations
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Users can view their own registrations"
  ON public.event_registrations
  FOR SELECT
  TO authenticated, anon
  USING (
    user_id = auth.uid()
    OR user_id IS NULL  -- Allow viewing registrations where user_id is NULL (guest registrations)
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

CREATE POLICY "Admins can update registrations"
  ON public.event_registrations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

CREATE POLICY "Admins can delete registrations"
  ON public.event_registrations
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

-- Step 7: Insert Lohri event if it doesn't exist
INSERT INTO public.events (
  name,
  description,
  event_date,
  event_time,
  location,
  capacity,
  registration_deadline,
  is_active,
  is_registration_open
)
SELECT 
  'Lohri Celebration 2026',
  'Join us for a festive Lohri celebration with free registrations!',
  '2026-01-13',
  '18:00:00',
  'Bannas Chowki',
  NULL,
  '2026-01-12 23:59:59',
  true,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.events WHERE name = 'Lohri Celebration 2026'
);

-- Step 8: Create helper functions if they don't exist
CREATE OR REPLACE FUNCTION get_active_event()
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  event_date DATE,
  event_time TIME,
  location TEXT,
  capacity INTEGER,
  registration_deadline TIMESTAMPTZ,
  is_active BOOLEAN,
  is_registration_open BOOLEAN,
  registration_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.name,
    e.description,
    e.event_date,
    e.event_time,
    e.location,
    e.capacity,
    e.registration_deadline,
    e.is_active,
    e.is_registration_open,
    COUNT(er.id) as registration_count
  FROM public.events e
  LEFT JOIN public.event_registrations er ON er.event_id = e.id AND er.registration_status = 'registered'
  WHERE e.is_active = true
    AND e.is_registration_open = true
    AND (e.registration_deadline IS NULL OR e.registration_deadline > NOW())
  GROUP BY e.id
  ORDER BY e.event_date ASC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_active_event() TO authenticated, anon;

CREATE OR REPLACE FUNCTION get_event_registration_count(p_event_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.event_registrations
  WHERE event_id = p_event_id
    AND registration_status = 'registered';
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_event_registration_count(UUID) TO authenticated, anon;

-- Step 9: Verify everything
SELECT '✅ Tables and policies created successfully!' as status;

SELECT 
  'Events table' as table_name,
  COUNT(*) as row_count
FROM public.events
UNION ALL
SELECT 
  'Event registrations table' as table_name,
  COUNT(*) as row_count
FROM public.event_registrations;

-- Verify RLS policies
SELECT 
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename IN ('events', 'event_registrations')
ORDER BY tablename, policyname;

SELECT '✅ Setup complete! Registration should work now.' as final_status;

