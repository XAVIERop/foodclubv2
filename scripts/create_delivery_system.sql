-- =====================================================
-- DELIVERY SYSTEM - Complete Database Schema
-- =====================================================
-- This script creates all tables, types, and functions
-- for the delivery management system with geo-based pricing
-- =====================================================

-- =====================================================
-- 1. CREATE ENUMS
-- =====================================================

-- Create enum types if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_status') THEN
    CREATE TYPE rider_status AS ENUM ('available', 'busy', 'offline');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status') THEN
    CREATE TYPE assignment_status AS ENUM ('assigned', 'accepted', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled');
  END IF;
END $$;

-- =====================================================
-- 2. CREATE TABLES
-- =====================================================

-- Delivery Riders Table
CREATE TABLE IF NOT EXISTS public.delivery_riders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  vehicle_type TEXT NOT NULL, -- 'bike', 'scooter', 'bicycle'
  vehicle_number TEXT,
  license_number TEXT,
  status rider_status NOT NULL DEFAULT 'offline',
  current_latitude NUMERIC,
  current_longitude NUMERIC,
  last_location_update TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  total_earnings DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Assignments Table
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE RESTRICT,
  status assignment_status NOT NULL DEFAULT 'assigned',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  delivery_proof_image_url TEXT,
  estimated_delivery_time TIMESTAMPTZ,
  actual_delivery_time TIMESTAMPTZ,
  -- Geo-based earnings breakdown
  distance_km NUMERIC,
  base_earnings NUMERIC DEFAULT 25.00,
  distance_surge NUMERIC DEFAULT 0,
  delivery_fee NUMERIC DEFAULT 0,
  peak_bonus NUMERIC DEFAULT 0,
  total_earnings NUMERIC NOT NULL DEFAULT 25.00,
  is_peak_hour BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Tracking Table (Real-time GPS updates)
CREATE TABLE IF NOT EXISTS public.delivery_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  accuracy NUMERIC,
  heading NUMERIC,
  speed NUMERIC,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Earnings Table
CREATE TABLE IF NOT EXISTS public.delivery_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  earnings_type TEXT NOT NULL, -- 'delivery', 'bonus', 'penalty'
  description TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'cancelled'
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================
-- 3. UPDATE EXISTING TABLES
-- =====================================================

-- Add delivery fields to orders table
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivery_rider_id UUID REFERENCES public.delivery_riders(id) ON DELETE SET NULL;

-- Add coordinates to cafes table (if not exists)
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS latitude NUMERIC,
ADD COLUMN IF NOT EXISTS longitude NUMERIC;

-- =====================================================
-- 4. CREATE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_delivery_riders_status ON public.delivery_riders(status, is_active);
CREATE INDEX IF NOT EXISTS idx_delivery_riders_location ON public.delivery_riders(current_latitude, current_longitude) WHERE current_latitude IS NOT NULL AND current_longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order ON public.delivery_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_rider ON public.delivery_assignments(rider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_status ON public.delivery_assignments(status);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_assignment ON public.delivery_tracking(assignment_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_timestamp ON public.delivery_tracking(timestamp);
CREATE INDEX IF NOT EXISTS idx_delivery_earnings_rider ON public.delivery_earnings(rider_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_rider ON public.orders(delivery_rider_id);
CREATE INDEX IF NOT EXISTS idx_cafes_coordinates ON public.cafes(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- =====================================================
-- 5. CREATE FUNCTIONS
-- =====================================================

-- Function: Calculate distance between two coordinates (Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance_km(
  lat1 NUMERIC,
  lng1 NUMERIC,
  lat2 NUMERIC,
  lng2 NUMERIC
)
RETURNS NUMERIC
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  RETURN (
    6371 * acos(
      LEAST(1.0, 
        cos(radians(lat1)) * 
        cos(radians(lat2)) * 
        cos(radians(lng2) - radians(lng1)) + 
        sin(radians(lat1)) * 
        sin(radians(lat2))
      )
    )
  );
END;
$$;

-- Function: Calculate delivery earnings (geo-based pricing)
CREATE OR REPLACE FUNCTION calculate_delivery_earnings(
  p_order_id UUID,
  p_distance_km NUMERIC,
  p_order_value NUMERIC,
  p_order_time TIMESTAMPTZ
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_base_earnings NUMERIC;
  v_distance_surge NUMERIC := 0;
  v_delivery_fee NUMERIC;
  v_peak_bonus NUMERIC := 0;
  v_total_earnings NUMERIC;
  v_is_peak_hour BOOLEAN;
  v_hour INTEGER;
BEGIN
  -- Determine if peak hour
  -- Peak hours: Lunch (12-2 PM), Dinner (7-9 PM), Late Night (10-11 PM)
  v_hour := EXTRACT(HOUR FROM p_order_time);
  v_is_peak_hour := (
    (v_hour >= 12 AND v_hour < 14) OR  -- Lunch: 12-2 PM
    (v_hour >= 19 AND v_hour < 21) OR  -- Dinner: 7-9 PM
    (v_hour >= 22 AND v_hour < 24)     -- Late Night: 10 PM-12 AM
  );
  
  -- Calculate base earnings and surge
  IF p_distance_km <= 3 THEN
    -- Within 3 km: base earnings (₹25 average)
    v_base_earnings := 25.00;
    v_distance_surge := 0;
  ELSE
    -- Beyond 3 km: no base, surge fee applies
    v_base_earnings := 0;
    v_distance_surge := (p_distance_km - 3) * 10;
  END IF;
  
  -- Calculate delivery fee based on order value
  IF p_order_value < 200 THEN
    v_delivery_fee := 30.00;
  ELSIF p_order_value < 500 THEN
    v_delivery_fee := 20.00;
  ELSIF p_order_value < 1000 THEN
    v_delivery_fee := 9.00;
  ELSE
    v_delivery_fee := 0.00;  -- Free delivery for ₹1000+
  END IF;
  
  -- Calculate peak bonus
  IF v_is_peak_hour THEN
    v_peak_bonus := 5.00;
  ELSE
    v_peak_bonus := 0.00;
  END IF;
  
  -- Calculate total
  v_total_earnings := v_base_earnings + v_distance_surge + v_delivery_fee + v_peak_bonus;
  
  -- Return breakdown
  RETURN json_build_object(
    'base_earnings', v_base_earnings,
    'distance_surge', v_distance_surge,
    'delivery_fee', v_delivery_fee,
    'peak_bonus', v_peak_bonus,
    'total_earnings', v_total_earnings,
    'is_peak_hour', v_is_peak_hour,
    'distance_km', p_distance_km
  );
END;
$$;

-- Function: Get delivery location coordinates
-- Returns GHS Main Gate for GHS users, or order coordinates for off-campus
CREATE OR REPLACE FUNCTION get_delivery_location_coords(
  p_order_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_profile RECORD;
  v_delivery_lat NUMERIC;
  v_delivery_lng NUMERIC;
  v_location_type TEXT;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get user profile to check residency
  SELECT * INTO v_profile FROM profiles WHERE id = v_order.user_id;
  
  -- GHS Main Gate coordinates (MUJ Main Gate)
  -- lat: 26.8445, lng: 75.5670
  
  -- Determine delivery location
  IF v_order.delivery_block = 'OFF_CAMPUS' THEN
    -- Off-campus: use order coordinates
    v_delivery_lat := v_order.delivery_latitude;
    v_delivery_lng := v_order.delivery_longitude;
    v_location_type := 'off_campus';
  ELSE
    -- GHS user: always GHS Main Gate
    v_delivery_lat := 26.8445;
    v_delivery_lng := 75.5670;
    v_location_type := 'ghs_main_gate';
  END IF;
  
  RETURN json_build_object(
    'latitude', v_delivery_lat,
    'longitude', v_delivery_lng,
    'location_type', v_location_type
  );
END;
$$;

-- Function: Auto-assign delivery rider
CREATE OR REPLACE FUNCTION auto_assign_delivery_rider(
  p_order_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_cafe RECORD;
  v_rider RECORD;
  v_assignment_id UUID;
  v_distance NUMERIC;
  v_min_distance NUMERIC := 999999;
  v_selected_rider_id UUID;
  v_delivery_coords JSON;
  v_earnings JSON;
  v_pickup_lat NUMERIC;
  v_pickup_lng NUMERIC;
  v_delivery_lat NUMERIC;
  v_delivery_lng NUMERIC;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get cafe details (pickup location)
  SELECT * INTO v_cafe FROM cafes WHERE id = v_order.cafe_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cafe not found';
  END IF;
  
  -- Check if cafe has coordinates
  IF v_cafe.latitude IS NULL OR v_cafe.longitude IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Cafe coordinates not set. Please add cafe coordinates first.'
    );
  END IF;
  
  v_pickup_lat := v_cafe.latitude;
  v_pickup_lng := v_cafe.longitude;
  
  -- Get delivery location coordinates
  v_delivery_coords := get_delivery_location_coords(p_order_id);
  v_delivery_lat := (v_delivery_coords->>'latitude')::NUMERIC;
  v_delivery_lng := (v_delivery_coords->>'longitude')::NUMERIC;
  
  -- Calculate distance from cafe to delivery location
  v_distance := calculate_distance_km(v_pickup_lat, v_pickup_lng, v_delivery_lat, v_delivery_lng);
  
  -- Find nearest available rider
  FOR v_rider IN 
    SELECT * FROM delivery_riders 
    WHERE status = 'available' 
      AND is_active = true
      AND current_latitude IS NOT NULL 
      AND current_longitude IS NOT NULL
  LOOP
    -- Calculate distance from rider to pickup (cafe)
    DECLARE
      v_rider_to_pickup_distance NUMERIC;
    BEGIN
      v_rider_to_pickup_distance := calculate_distance_km(
        v_rider.current_latitude,
        v_rider.current_longitude,
        v_pickup_lat,
        v_pickup_lng
      );
      
      IF v_rider_to_pickup_distance < v_min_distance THEN
        v_min_distance := v_rider_to_pickup_distance;
        v_selected_rider_id := v_rider.id;
      END IF;
    END;
  END LOOP;
  
  -- If no rider found, return error
  IF v_selected_rider_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'No available riders found'
    );
  END IF;
  
  -- Calculate earnings
  v_earnings := calculate_delivery_earnings(
    p_order_id,
    v_distance,
    v_order.total_amount,
    v_order.created_at
  );
  
  -- Create assignment
  INSERT INTO delivery_assignments (
    order_id,
    rider_id,
    status,
    estimated_delivery_time,
    distance_km,
    base_earnings,
    distance_surge,
    delivery_fee,
    peak_bonus,
    total_earnings,
    is_peak_hour
  ) VALUES (
    p_order_id,
    v_selected_rider_id,
    'assigned',
    v_order.estimated_delivery,
    v_distance,
    (v_earnings->>'base_earnings')::NUMERIC,
    (v_earnings->>'distance_surge')::NUMERIC,
    (v_earnings->>'delivery_fee')::NUMERIC,
    (v_earnings->>'peak_bonus')::NUMERIC,
    (v_earnings->>'total_earnings')::NUMERIC,
    (v_earnings->>'is_peak_hour')::BOOLEAN
  )
  RETURNING id INTO v_assignment_id;
  
  -- Update order
  UPDATE orders
  SET 
    delivery_rider_id = v_selected_rider_id,
    delivery_assigned_at = now()
  WHERE id = p_order_id;
  
  -- Update rider status to busy
  UPDATE delivery_riders
  SET status = 'busy'
  WHERE id = v_selected_rider_id;
  
  -- Return success
  RETURN json_build_object(
    'success', true,
    'assignment_id', v_assignment_id,
    'rider_id', v_selected_rider_id,
    'distance_km', v_distance,
    'rider_to_pickup_distance_km', v_min_distance,
    'earnings', v_earnings
  );
END;
$$;

-- Function: Trigger auto-assignment on order confirmation
CREATE OR REPLACE FUNCTION trigger_auto_assign_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Auto-assign when order is confirmed
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    -- Only assign if not already assigned
    IF NEW.delivery_rider_id IS NULL THEN
      PERFORM auto_assign_delivery_rider(NEW.id);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS auto_assign_delivery_trigger ON public.orders;
CREATE TRIGGER auto_assign_delivery_trigger
AFTER UPDATE ON public.orders
FOR EACH ROW
WHEN (NEW.status = 'confirmed' AND OLD.status != 'confirmed')
EXECUTE FUNCTION trigger_auto_assign_delivery();

-- =====================================================
-- 6. ENABLE ROW LEVEL SECURITY
-- =====================================================

-- Ensure is_super_admin() function exists (from fix_super_admin_profiles_rls.sql)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'super_admin'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

ALTER TABLE public.delivery_riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_earnings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 7. CREATE RLS POLICIES
-- =====================================================

-- Delivery Riders Policies
DROP POLICY IF EXISTS "Riders can view their own profile" ON public.delivery_riders;
CREATE POLICY "Riders can view their own profile"
  ON public.delivery_riders FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Riders can update their own profile" ON public.delivery_riders;
CREATE POLICY "Riders can update their own profile"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Riders can update their own location" ON public.delivery_riders;
CREATE POLICY "Riders can update their own location"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Super admins can view all riders" ON public.delivery_riders;
CREATE POLICY "Super admins can view all riders"
  ON public.delivery_riders FOR SELECT
  USING (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can manage all riders" ON public.delivery_riders;
CREATE POLICY "Super admins can manage all riders"
  ON public.delivery_riders FOR ALL
  USING (public.is_super_admin());

-- Delivery Assignments Policies
DROP POLICY IF EXISTS "Riders can view their own assignments" ON public.delivery_assignments;
CREATE POLICY "Riders can view their own assignments"
  ON public.delivery_assignments FOR SELECT
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Riders can update their own assignments" ON public.delivery_assignments;
CREATE POLICY "Riders can update their own assignments"
  ON public.delivery_assignments FOR UPDATE
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers can view assignments for their orders" ON public.delivery_assignments;
CREATE POLICY "Customers can view assignments for their orders"
  ON public.delivery_assignments FOR SELECT
  USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Cafes can view assignments for their orders" ON public.delivery_assignments;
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

DROP POLICY IF EXISTS "Super admins can view all assignments" ON public.delivery_assignments;
CREATE POLICY "Super admins can view all assignments"
  ON public.delivery_assignments FOR SELECT
  USING (public.is_super_admin());

-- Delivery Tracking Policies
DROP POLICY IF EXISTS "Riders can insert their own location updates" ON public.delivery_tracking;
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

DROP POLICY IF EXISTS "Customers can view tracking for their orders" ON public.delivery_tracking;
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

DROP POLICY IF EXISTS "Super admins can view all tracking" ON public.delivery_tracking;
CREATE POLICY "Super admins can view all tracking"
  ON public.delivery_tracking FOR SELECT
  USING (
    public.is_super_admin()
  );

-- Delivery Earnings Policies
DROP POLICY IF EXISTS "Riders can view their own earnings" ON public.delivery_earnings;
CREATE POLICY "Riders can view their own earnings"
  ON public.delivery_earnings FOR SELECT
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Super admins can view all earnings" ON public.delivery_earnings;
CREATE POLICY "Super admins can view all earnings"
  ON public.delivery_earnings FOR SELECT
  USING (
    public.is_super_admin()
  );

-- =====================================================
-- 8. GRANT PERMISSIONS
-- =====================================================

GRANT EXECUTE ON FUNCTION calculate_distance_km TO authenticated, anon;
GRANT EXECUTE ON FUNCTION calculate_delivery_earnings TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_delivery_location_coords TO authenticated, anon;
GRANT EXECUTE ON FUNCTION auto_assign_delivery_rider TO authenticated, service_role;

-- =====================================================
-- 9. SUCCESS MESSAGE
-- =====================================================

SELECT '✅ Delivery system database schema created successfully!' as status;
SELECT '📋 Next steps:' as info;
SELECT '  1. Add cafe coordinates (latitude, longitude) to cafes table' as step1;
SELECT '  2. Create delivery rider accounts' as step2;
SELECT '  3. Test auto-assignment function' as step3;


-- =====================================================
-- This script creates all tables, types, and functions
-- for the delivery management system with geo-based pricing
-- =====================================================

-- =====================================================
-- 1. CREATE ENUMS
-- =====================================================

-- Enum types already created above, skip if running script multiple times

-- =====================================================
-- 2. CREATE TABLES
-- =====================================================

-- Delivery Riders Table
CREATE TABLE IF NOT EXISTS public.delivery_riders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  vehicle_type TEXT NOT NULL, -- 'bike', 'scooter', 'bicycle'
  vehicle_number TEXT,
  license_number TEXT,
  status rider_status NOT NULL DEFAULT 'offline',
  current_latitude NUMERIC,
  current_longitude NUMERIC,
  last_location_update TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  total_earnings DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Assignments Table
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE RESTRICT,
  status assignment_status NOT NULL DEFAULT 'assigned',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  delivery_proof_image_url TEXT,
  estimated_delivery_time TIMESTAMPTZ,
  actual_delivery_time TIMESTAMPTZ,
  -- Geo-based earnings breakdown
  distance_km NUMERIC,
  base_earnings NUMERIC DEFAULT 25.00,
  distance_surge NUMERIC DEFAULT 0,
  delivery_fee NUMERIC DEFAULT 0,
  peak_bonus NUMERIC DEFAULT 0,
  total_earnings NUMERIC NOT NULL DEFAULT 25.00,
  is_peak_hour BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Tracking Table (Real-time GPS updates)
CREATE TABLE IF NOT EXISTS public.delivery_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  accuracy NUMERIC,
  heading NUMERIC,
  speed NUMERIC,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Delivery Earnings Table
CREATE TABLE IF NOT EXISTS public.delivery_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  earnings_type TEXT NOT NULL, -- 'delivery', 'bonus', 'penalty'
  description TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'cancelled'
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================
-- 3. UPDATE EXISTING TABLES
-- =====================================================

-- Add delivery fields to orders table
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivery_rider_id UUID REFERENCES public.delivery_riders(id) ON DELETE SET NULL;

-- Add coordinates to cafes table (if not exists)
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS latitude NUMERIC,
ADD COLUMN IF NOT EXISTS longitude NUMERIC;

-- =====================================================
-- 4. CREATE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_delivery_riders_status ON public.delivery_riders(status, is_active);
CREATE INDEX IF NOT EXISTS idx_delivery_riders_location ON public.delivery_riders(current_latitude, current_longitude) WHERE current_latitude IS NOT NULL AND current_longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order ON public.delivery_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_rider ON public.delivery_assignments(rider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_status ON public.delivery_assignments(status);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_assignment ON public.delivery_tracking(assignment_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_timestamp ON public.delivery_tracking(timestamp);
CREATE INDEX IF NOT EXISTS idx_delivery_earnings_rider ON public.delivery_earnings(rider_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_rider ON public.orders(delivery_rider_id);
CREATE INDEX IF NOT EXISTS idx_cafes_coordinates ON public.cafes(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- =====================================================
-- 5. CREATE FUNCTIONS
-- =====================================================

-- Function: Calculate distance between two coordinates (Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance_km(
  lat1 NUMERIC,
  lng1 NUMERIC,
  lat2 NUMERIC,
  lng2 NUMERIC
)
RETURNS NUMERIC
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  RETURN (
    6371 * acos(
      LEAST(1.0, 
        cos(radians(lat1)) * 
        cos(radians(lat2)) * 
        cos(radians(lng2) - radians(lng1)) + 
        sin(radians(lat1)) * 
        sin(radians(lat2))
      )
    )
  );
END;
$$;

-- Function: Calculate delivery earnings (geo-based pricing)
CREATE OR REPLACE FUNCTION calculate_delivery_earnings(
  p_order_id UUID,
  p_distance_km NUMERIC,
  p_order_value NUMERIC,
  p_order_time TIMESTAMPTZ
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_base_earnings NUMERIC;
  v_distance_surge NUMERIC := 0;
  v_delivery_fee NUMERIC;
  v_peak_bonus NUMERIC := 0;
  v_total_earnings NUMERIC;
  v_is_peak_hour BOOLEAN;
  v_hour INTEGER;
BEGIN
  -- Determine if peak hour
  -- Peak hours: Lunch (12-2 PM), Dinner (7-9 PM), Late Night (10-11 PM)
  v_hour := EXTRACT(HOUR FROM p_order_time);
  v_is_peak_hour := (
    (v_hour >= 12 AND v_hour < 14) OR  -- Lunch: 12-2 PM
    (v_hour >= 19 AND v_hour < 21) OR  -- Dinner: 7-9 PM
    (v_hour >= 22 AND v_hour < 24)     -- Late Night: 10 PM-12 AM
  );
  
  -- Calculate base earnings and surge
  IF p_distance_km <= 3 THEN
    -- Within 3 km: base earnings (₹25 average)
    v_base_earnings := 25.00;
    v_distance_surge := 0;
  ELSE
    -- Beyond 3 km: no base, surge fee applies
    v_base_earnings := 0;
    v_distance_surge := (p_distance_km - 3) * 10;
  END IF;
  
  -- Calculate delivery fee based on order value
  IF p_order_value < 200 THEN
    v_delivery_fee := 30.00;
  ELSIF p_order_value < 500 THEN
    v_delivery_fee := 20.00;
  ELSIF p_order_value < 1000 THEN
    v_delivery_fee := 9.00;
  ELSE
    v_delivery_fee := 0.00;  -- Free delivery for ₹1000+
  END IF;
  
  -- Calculate peak bonus
  IF v_is_peak_hour THEN
    v_peak_bonus := 5.00;
  ELSE
    v_peak_bonus := 0.00;
  END IF;
  
  -- Calculate total
  v_total_earnings := v_base_earnings + v_distance_surge + v_delivery_fee + v_peak_bonus;
  
  -- Return breakdown
  RETURN json_build_object(
    'base_earnings', v_base_earnings,
    'distance_surge', v_distance_surge,
    'delivery_fee', v_delivery_fee,
    'peak_bonus', v_peak_bonus,
    'total_earnings', v_total_earnings,
    'is_peak_hour', v_is_peak_hour,
    'distance_km', p_distance_km
  );
END;
$$;

-- Function: Get delivery location coordinates
-- Returns GHS Main Gate for GHS users, or order coordinates for off-campus
CREATE OR REPLACE FUNCTION get_delivery_location_coords(
  p_order_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_profile RECORD;
  v_delivery_lat NUMERIC;
  v_delivery_lng NUMERIC;
  v_location_type TEXT;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get user profile to check residency
  SELECT * INTO v_profile FROM profiles WHERE id = v_order.user_id;
  
  -- GHS Main Gate coordinates (MUJ Main Gate)
  -- lat: 26.8445, lng: 75.5670
  
  -- Determine delivery location
  IF v_order.delivery_block = 'OFF_CAMPUS' THEN
    -- Off-campus: use order coordinates
    v_delivery_lat := v_order.delivery_latitude;
    v_delivery_lng := v_order.delivery_longitude;
    v_location_type := 'off_campus';
  ELSE
    -- GHS user: always GHS Main Gate
    v_delivery_lat := 26.8445;
    v_delivery_lng := 75.5670;
    v_location_type := 'ghs_main_gate';
  END IF;
  
  RETURN json_build_object(
    'latitude', v_delivery_lat,
    'longitude', v_delivery_lng,
    'location_type', v_location_type
  );
END;
$$;

-- Function: Auto-assign delivery rider
CREATE OR REPLACE FUNCTION auto_assign_delivery_rider(
  p_order_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_cafe RECORD;
  v_rider RECORD;
  v_assignment_id UUID;
  v_distance NUMERIC;
  v_min_distance NUMERIC := 999999;
  v_selected_rider_id UUID;
  v_delivery_coords JSON;
  v_earnings JSON;
  v_pickup_lat NUMERIC;
  v_pickup_lng NUMERIC;
  v_delivery_lat NUMERIC;
  v_delivery_lng NUMERIC;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get cafe details (pickup location)
  SELECT * INTO v_cafe FROM cafes WHERE id = v_order.cafe_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cafe not found';
  END IF;
  
  -- Check if cafe has coordinates
  IF v_cafe.latitude IS NULL OR v_cafe.longitude IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Cafe coordinates not set. Please add cafe coordinates first.'
    );
  END IF;
  
  v_pickup_lat := v_cafe.latitude;
  v_pickup_lng := v_cafe.longitude;
  
  -- Get delivery location coordinates
  v_delivery_coords := get_delivery_location_coords(p_order_id);
  v_delivery_lat := (v_delivery_coords->>'latitude')::NUMERIC;
  v_delivery_lng := (v_delivery_coords->>'longitude')::NUMERIC;
  
  -- Calculate distance from cafe to delivery location
  v_distance := calculate_distance_km(v_pickup_lat, v_pickup_lng, v_delivery_lat, v_delivery_lng);
  
  -- Find nearest available rider
  FOR v_rider IN 
    SELECT * FROM delivery_riders 
    WHERE status = 'available' 
      AND is_active = true
      AND current_latitude IS NOT NULL 
      AND current_longitude IS NOT NULL
  LOOP
    -- Calculate distance from rider to pickup (cafe)
    DECLARE
      v_rider_to_pickup_distance NUMERIC;
    BEGIN
      v_rider_to_pickup_distance := calculate_distance_km(
        v_rider.current_latitude,
        v_rider.current_longitude,
        v_pickup_lat,
        v_pickup_lng
      );
      
      IF v_rider_to_pickup_distance < v_min_distance THEN
        v_min_distance := v_rider_to_pickup_distance;
        v_selected_rider_id := v_rider.id;
      END IF;
    END;
  END LOOP;
  
  -- If no rider found, return error
  IF v_selected_rider_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'No available riders found'
    );
  END IF;
  
  -- Calculate earnings
  v_earnings := calculate_delivery_earnings(
    p_order_id,
    v_distance,
    v_order.total_amount,
    v_order.created_at
  );
  
  -- Create assignment
  INSERT INTO delivery_assignments (
    order_id,
    rider_id,
    status,
    estimated_delivery_time,
    distance_km,
    base_earnings,
    distance_surge,
    delivery_fee,
    peak_bonus,
    total_earnings,
    is_peak_hour
  ) VALUES (
    p_order_id,
    v_selected_rider_id,
    'assigned',
    v_order.estimated_delivery,
    v_distance,
    (v_earnings->>'base_earnings')::NUMERIC,
    (v_earnings->>'distance_surge')::NUMERIC,
    (v_earnings->>'delivery_fee')::NUMERIC,
    (v_earnings->>'peak_bonus')::NUMERIC,
    (v_earnings->>'total_earnings')::NUMERIC,
    (v_earnings->>'is_peak_hour')::BOOLEAN
  )
  RETURNING id INTO v_assignment_id;
  
  -- Update order
  UPDATE orders
  SET 
    delivery_rider_id = v_selected_rider_id,
    delivery_assigned_at = now()
  WHERE id = p_order_id;
  
  -- Update rider status to busy
  UPDATE delivery_riders
  SET status = 'busy'
  WHERE id = v_selected_rider_id;
  
  -- Return success
  RETURN json_build_object(
    'success', true,
    'assignment_id', v_assignment_id,
    'rider_id', v_selected_rider_id,
    'distance_km', v_distance,
    'rider_to_pickup_distance_km', v_min_distance,
    'earnings', v_earnings
  );
END;
$$;

-- Function: Trigger auto-assignment on order confirmation
CREATE OR REPLACE FUNCTION trigger_auto_assign_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Auto-assign when order is confirmed
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    -- Only assign if not already assigned
    IF NEW.delivery_rider_id IS NULL THEN
      PERFORM auto_assign_delivery_rider(NEW.id);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS auto_assign_delivery_trigger ON public.orders;
CREATE TRIGGER auto_assign_delivery_trigger
AFTER UPDATE ON public.orders
FOR EACH ROW
WHEN (NEW.status = 'confirmed' AND OLD.status != 'confirmed')
EXECUTE FUNCTION trigger_auto_assign_delivery();

-- =====================================================
-- 6. ENABLE ROW LEVEL SECURITY
-- =====================================================

-- Ensure is_super_admin() function exists (from fix_super_admin_profiles_rls.sql)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.user_type = 'super_admin'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

ALTER TABLE public.delivery_riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_earnings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 7. CREATE RLS POLICIES
-- =====================================================

-- Delivery Riders Policies
DROP POLICY IF EXISTS "Riders can view their own profile" ON public.delivery_riders;
CREATE POLICY "Riders can view their own profile"
  ON public.delivery_riders FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Riders can update their own profile" ON public.delivery_riders;
CREATE POLICY "Riders can update their own profile"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Riders can update their own location" ON public.delivery_riders;
CREATE POLICY "Riders can update their own location"
  ON public.delivery_riders FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Super admins can view all riders" ON public.delivery_riders;
CREATE POLICY "Super admins can view all riders"
  ON public.delivery_riders FOR SELECT
  USING (
    public.is_super_admin()
  );

DROP POLICY IF EXISTS "Super admins can manage all riders" ON public.delivery_riders;
CREATE POLICY "Super admins can manage all riders"
  ON public.delivery_riders FOR ALL
  USING (
    public.is_super_admin()
  );

-- Delivery Assignments Policies
DROP POLICY IF EXISTS "Riders can view their own assignments" ON public.delivery_assignments;
CREATE POLICY "Riders can view their own assignments"
  ON public.delivery_assignments FOR SELECT
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Riders can update their own assignments" ON public.delivery_assignments;
CREATE POLICY "Riders can update their own assignments"
  ON public.delivery_assignments FOR UPDATE
  USING (
    rider_id IN (
      SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers can view assignments for their orders" ON public.delivery_assignments;
CREATE POLICY "Customers can view assignments for their orders"
  ON public.delivery_assignments FOR SELECT
  USING (
    order_id IN (
      SELECT id FROM public.orders WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Cafes can view assignments for their orders" ON public.delivery_assignments;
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

DROP POLICY IF EXISTS "Super admins can view all assignments" ON public.delivery_assignments;
CREATE POLICY "Super admins can view all assignments"
  ON public.delivery_assignments FOR SELECT
  USING (public.is_super_admin());

-- Delivery Tracking Policies
DROP POLICY IF EXISTS "Riders can insert their own location updates" ON public.delivery_tracking;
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

DROP POLICY IF EXISTS "Customers can view tracking for their orders" ON public.delivery_tracking;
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

DROP POLICY IF EXISTS "Super admins can view all tracking" ON public.delivery_tracking;
CREATE POLICY "Super admins can view all tracking"
  ON public.delivery_tracking FOR SELECT
  USING (
    public.is_super_admin()
  );

-- Delivery Earnings Policies
DROP POLICY IF EXISTS "Riders can view their own earnings" ON public.delivery_earnings;
CREATE POLICY "Riders can view their own earnings"
  ON public.delivery_earnings FOR SELECT
  USING (rider_id IN (SELECT id FROM public.delivery_riders WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Super admins can view all earnings" ON public.delivery_earnings;
CREATE POLICY "Super admins can view all earnings"
  ON public.delivery_earnings FOR SELECT
  USING (
    public.is_super_admin()
  );

-- =====================================================
-- 8. GRANT PERMISSIONS
-- =====================================================

GRANT EXECUTE ON FUNCTION calculate_distance_km TO authenticated, anon;
GRANT EXECUTE ON FUNCTION calculate_delivery_earnings TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_delivery_location_coords TO authenticated, anon;
GRANT EXECUTE ON FUNCTION auto_assign_delivery_rider TO authenticated, service_role;

-- =====================================================
-- 9. SUCCESS MESSAGE
-- =====================================================

SELECT '✅ Delivery system database schema created successfully!' as status;
SELECT '📋 Next steps:' as info;
SELECT '  1. Add cafe coordinates (latitude, longitude) to cafes table' as step1;
SELECT '  2. Create delivery rider accounts' as step2;
SELECT '  3. Test auto-assignment function' as step3;

