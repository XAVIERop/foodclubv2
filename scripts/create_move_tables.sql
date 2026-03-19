-- =============================================
-- CIRCL MOVE — Database Schema
-- Run this in the Supabase SQL Editor
-- =============================================

-- 0. Add 'name' alias column to profiles so Move queries work
--    (Food Club uses 'full_name', Move code reads 'name')
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'name'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN name TEXT GENERATED ALWAYS AS (full_name) STORED;
  END IF;
END $$;

-- 1. User roles for Move (driver, rental_owner, etc.)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'driver', 'rental_owner', 'admin')),
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- 2. Driver profiles
CREATE TABLE IF NOT EXISTS public.driver_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL DEFAULT 'auto',
  vehicle_model TEXT NOT NULL DEFAULT '',
  vehicle_number TEXT NOT NULL DEFAULT '',
  driver_photo_url TEXT,
  vehicle_photo_url TEXT,
  rating DECIMAL(3, 2) DEFAULT 5.00,
  total_rides INT DEFAULT 0,
  is_online BOOLEAN DEFAULT false,
  accepting_rides BOOLEAN DEFAULT true,
  price_per_km DECIMAL(10, 2) DEFAULT 12.00,
  base_fare DECIMAL(10, 2) DEFAULT 30.00,
  shared_ride_seats INT DEFAULT 4,
  current_latitude DECIMAL(10, 7),
  current_longitude DECIMAL(10, 7),
  current_vehicle_state TEXT DEFAULT 'idle' CHECK (current_vehicle_state IN ('idle', 'solo_ride', 'shared_ride')),
  current_ride_id UUID,
  current_ride_type TEXT CHECK (current_ride_type IN ('solo', 'shared')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. On-demand solo cab bookings
CREATE TABLE IF NOT EXISTS public.on_demand_cabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.profiles(id),
  vehicle_id UUID,
  pickup_location TEXT NOT NULL,
  drop_location TEXT NOT NULL,
  pickup_lat DECIMAL(10, 7),
  pickup_lng DECIMAL(10, 7),
  drop_lat DECIMAL(10, 7),
  drop_lng DECIMAL(10, 7),
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'rejected')),
  scheduled_time TIMESTAMPTZ,
  distance_km DECIMAL(10, 2),
  otp_code TEXT,
  otp_verified BOOLEAN DEFAULT false,
  accepted_at TIMESTAMPTZ,
  arrived_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Shared rides (created by students, driver assigned later)
CREATE TABLE IF NOT EXISTS public.cab_rides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES public.profiles(id),
  route_from TEXT NOT NULL,
  route_to TEXT NOT NULL,
  departure_time TIMESTAMPTZ NOT NULL,
  total_seats INT NOT NULL DEFAULT 4,
  available_seats INT NOT NULL DEFAULT 4,
  price_per_seat DECIMAL(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'in_progress', 'completed', 'cancelled')),
  distance_km DECIMAL(10, 2),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Seat bookings for shared rides
CREATE TABLE IF NOT EXISTS public.cab_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id UUID NOT NULL REFERENCES public.cab_rides(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seats_booked INT NOT NULL DEFAULT 1,
  pickup_location TEXT,
  dropoff_location TEXT,
  pickup_lat DECIMAL(10, 7),
  pickup_lng DECIMAL(10, 7),
  dropoff_lat DECIMAL(10, 7),
  dropoff_lng DECIMAL(10, 7),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Rental shops
CREATE TABLE IF NOT EXISTS public.rental_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  rating DECIMAL(3, 2) DEFAULT 5.00,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 7. Rental vehicles
CREATE TABLE IF NOT EXISTS public.rental_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.rental_shops(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('bike', 'scooty', 'car')),
  model TEXT NOT NULL,
  hourly_rate DECIMAL(10, 2) DEFAULT 0,
  daily_rate DECIMAL(10, 2) DEFAULT 0,
  weekly_rate DECIMAL(10, 2) DEFAULT 0,
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'rented', 'maintenance')),
  image_url TEXT,
  features TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Rental bookings
CREATE TABLE IF NOT EXISTS public.rental_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.rental_vehicles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Driver ratings
CREATE TABLE IF NOT EXISTS public.driver_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ride_id UUID NOT NULL,
  ride_type TEXT NOT NULL CHECK (ride_type IN ('solo', 'shared')),
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Driver applications (pending approval)
CREATE TABLE IF NOT EXISTS public.driver_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_number TEXT NOT NULL,
  driver_photo_url TEXT,
  vehicle_photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Rental owner applications
CREATE TABLE IF NOT EXISTS public.rental_owner_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- Indexes
-- =============================================
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);
CREATE INDEX IF NOT EXISTS idx_driver_profiles_online ON public.driver_profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_on_demand_cabs_student ON public.on_demand_cabs(student_id);
CREATE INDEX IF NOT EXISTS idx_on_demand_cabs_driver ON public.on_demand_cabs(driver_id);
CREATE INDEX IF NOT EXISTS idx_on_demand_cabs_status ON public.on_demand_cabs(status);
CREATE INDEX IF NOT EXISTS idx_cab_rides_status ON public.cab_rides(status);
CREATE INDEX IF NOT EXISTS idx_cab_rides_driver ON public.cab_rides(driver_id);
CREATE INDEX IF NOT EXISTS idx_cab_bookings_ride ON public.cab_bookings(ride_id);
CREATE INDEX IF NOT EXISTS idx_cab_bookings_student ON public.cab_bookings(student_id);
CREATE INDEX IF NOT EXISTS idx_rental_vehicles_shop ON public.rental_vehicles(shop_id);
CREATE INDEX IF NOT EXISTS idx_rental_bookings_vehicle ON public.rental_bookings(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_rental_bookings_student ON public.rental_bookings(student_id);

-- =============================================
-- RLS
-- =============================================
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.on_demand_cabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cab_rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cab_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_owner_applications ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read their own roles
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own roles" ON public.user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Driver profiles: public read, owner write
CREATE POLICY "Anyone can view driver profiles" ON public.driver_profiles FOR SELECT USING (true);
CREATE POLICY "Drivers can update their profile" ON public.driver_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Drivers can insert their profile" ON public.driver_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Solo cabs: students and drivers can see their own rides
CREATE POLICY "Students can view their cab rides" ON public.on_demand_cabs FOR SELECT USING (auth.uid() = student_id OR auth.uid() = driver_id);
CREATE POLICY "Students can create cab rides" ON public.on_demand_cabs FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Drivers can update cab rides" ON public.on_demand_cabs FOR UPDATE USING (auth.uid() = driver_id OR auth.uid() = student_id);

-- Shared rides: public read for open rides
CREATE POLICY "Anyone can view open rides" ON public.cab_rides FOR SELECT USING (true);
CREATE POLICY "Users can create rides" ON public.cab_rides FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Participants can update rides" ON public.cab_rides FOR UPDATE USING (auth.uid() = driver_id OR auth.uid() = created_by);

-- Cab bookings
CREATE POLICY "Users can view their bookings" ON public.cab_bookings FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Users can create bookings" ON public.cab_bookings FOR INSERT WITH CHECK (auth.uid() = student_id);

-- Rental shops: public read
CREATE POLICY "Anyone can view shops" ON public.rental_shops FOR SELECT USING (true);
CREATE POLICY "Owners can manage shops" ON public.rental_shops FOR ALL USING (auth.uid() = user_id);

-- Rental vehicles: public read
CREATE POLICY "Anyone can view vehicles" ON public.rental_vehicles FOR SELECT USING (true);
CREATE POLICY "Shop owners can manage vehicles" ON public.rental_vehicles FOR ALL
  USING (EXISTS (SELECT 1 FROM public.rental_shops WHERE id = rental_vehicles.shop_id AND user_id = auth.uid()));

-- Rental bookings
CREATE POLICY "Students can view their rental bookings" ON public.rental_bookings FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Students can create rental bookings" ON public.rental_bookings FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Shop owners can view their vehicle bookings" ON public.rental_bookings FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.rental_vehicles rv JOIN public.rental_shops rs ON rv.shop_id = rs.id WHERE rv.id = rental_bookings.vehicle_id AND rs.user_id = auth.uid()));
CREATE POLICY "Shop owners can update booking status" ON public.rental_bookings FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.rental_vehicles rv JOIN public.rental_shops rs ON rv.shop_id = rs.id WHERE rv.id = rental_bookings.vehicle_id AND rs.user_id = auth.uid()));

-- Driver ratings
CREATE POLICY "Anyone can view ratings" ON public.driver_ratings FOR SELECT USING (true);
CREATE POLICY "Students can rate drivers" ON public.driver_ratings FOR INSERT WITH CHECK (auth.uid() = student_id);

-- Applications
CREATE POLICY "Users can view their applications" ON public.driver_applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create applications" ON public.driver_applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view their rental applications" ON public.rental_owner_applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create rental applications" ON public.rental_owner_applications FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Super admin full access
CREATE POLICY "Super admin full access user_roles" ON public.user_roles FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access driver_profiles" ON public.driver_profiles FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access on_demand_cabs" ON public.on_demand_cabs FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access cab_rides" ON public.cab_rides FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access cab_bookings" ON public.cab_bookings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access rental_shops" ON public.rental_shops FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access rental_vehicles" ON public.rental_vehicles FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access rental_bookings" ON public.rental_bookings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access driver_ratings" ON public.driver_ratings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access driver_applications" ON public.driver_applications FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));
CREATE POLICY "Super admin full access rental_owner_applications" ON public.rental_owner_applications FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin'));

-- =============================================
-- RPC: Atomic shared ride seat booking
-- =============================================
CREATE OR REPLACE FUNCTION book_shared_ride_seat(
  p_ride_id UUID,
  p_student_id UUID,
  p_seats INT DEFAULT 1,
  p_pickup TEXT DEFAULT NULL,
  p_dropoff TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_available INT;
BEGIN
  SELECT available_seats INTO v_available FROM public.cab_rides WHERE id = p_ride_id FOR UPDATE;
  IF v_available IS NULL OR v_available < p_seats THEN
    RETURN FALSE;
  END IF;
  UPDATE public.cab_rides SET available_seats = available_seats - p_seats WHERE id = p_ride_id;
  INSERT INTO public.cab_bookings (ride_id, student_id, seats_booked, pickup_location, dropoff_location)
    VALUES (p_ride_id, p_student_id, p_seats, p_pickup, p_dropoff);
  IF v_available - p_seats = 0 THEN
    UPDATE public.cab_rides SET status = 'full' WHERE id = p_ride_id;
  END IF;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- RPC: Update driver rating average
-- =============================================
CREATE OR REPLACE FUNCTION update_driver_rating(p_driver_id UUID) RETURNS VOID AS $$
DECLARE
  v_avg DECIMAL;
BEGIN
  SELECT COALESCE(AVG(rating), 5.0) INTO v_avg FROM public.driver_ratings WHERE driver_id = p_driver_id;
  UPDATE public.driver_profiles SET rating = ROUND(v_avg, 2) WHERE user_id = p_driver_id;
END;
$$ LANGUAGE plpgsql;
