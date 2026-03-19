-- Check if events tables exist and create them if needed

-- Check if events table exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'events') THEN
    RAISE NOTICE 'Creating events table...';
    
    CREATE TABLE public.events (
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
    
    RAISE NOTICE 'Events table created!';
  ELSE
    RAISE NOTICE 'Events table already exists';
  END IF;
END $$;

-- Check if event_registrations table exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'event_registrations') THEN
    RAISE NOTICE 'Creating event_registrations table...';
    
    CREATE TABLE public.event_registrations (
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
    
    RAISE NOTICE 'Event_registrations table created!';
  ELSE
    RAISE NOTICE 'Event_registrations table already exists';
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id ON public.event_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_email ON public.event_registrations(email);
CREATE INDEX IF NOT EXISTS idx_events_is_active ON public.events(is_active);
CREATE INDEX IF NOT EXISTS idx_events_is_registration_open ON public.events(is_registration_open);

-- Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can view active events" ON public.events;
DROP POLICY IF EXISTS "Admins can manage events" ON public.events;
DROP POLICY IF EXISTS "Anyone can register for events" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can view their own registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can manage registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins can delete registrations" ON public.event_registrations;

-- RLS Policies for events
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

-- RLS Policies for event_registrations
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

-- Insert Lohri event if it doesn't exist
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

-- Verify tables exist
SELECT 
  'Tables created successfully!' as status,
  (SELECT COUNT(*) FROM public.events) as events_count,
  (SELECT COUNT(*) FROM public.event_registrations) as registrations_count;





