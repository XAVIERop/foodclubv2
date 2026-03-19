-- =============================================
-- CIRCL MOVE — Seed Data
-- Run this AFTER create_move_tables.sql
-- Uses your own user ID as the driver/owner for testing
-- =============================================

-- Replace this with your actual Supabase user ID (from profiles table)
-- You can find it with: SELECT id, full_name FROM profiles LIMIT 5;
DO $$
DECLARE
  v_user_id UUID;
  v_shop_id UUID;
BEGIN
  -- Pick the first user from profiles as the test driver/owner
  SELECT id INTO v_user_id FROM public.profiles LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE NOTICE 'No users found in profiles table. Skipping seed data.';
    RETURN;
  END IF;

  -- =====================
  -- 1. Give user driver + rental_owner roles
  -- =====================
  INSERT INTO public.user_roles (user_id, role, is_active) VALUES
    (v_user_id, 'student', true),
    (v_user_id, 'driver', true),
    (v_user_id, 'rental_owner', true)
  ON CONFLICT (user_id, role) DO UPDATE SET is_active = true;

  -- =====================
  -- 2. Create driver profile
  -- =====================
  INSERT INTO public.driver_profiles (
    user_id, vehicle_type, vehicle_model, vehicle_number,
    rating, total_rides, is_online, accepting_rides,
    price_per_km, base_fare, shared_ride_seats
  ) VALUES (
    v_user_id, 'auto', 'Bajaj RE Compact', 'RJ 14 AB 1234',
    4.80, 150, true, true,
    12.00, 30.00, 3
  ) ON CONFLICT (user_id) DO UPDATE SET
    is_online = true, accepting_rides = true;

  -- =====================
  -- 3. Create rental shop + vehicles
  -- =====================
  INSERT INTO public.rental_shops (user_id, shop_name, rating)
    VALUES (v_user_id, 'Campus Wheels', 4.70)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT id INTO v_shop_id FROM public.rental_shops WHERE user_id = v_user_id;

  INSERT INTO public.rental_vehicles (shop_id, vehicle_type, model, hourly_rate, daily_rate, weekly_rate, availability) VALUES
    (v_shop_id, 'scooty', 'Honda Activa 6G', 40, 350, 2000, 'available'),
    (v_shop_id, 'scooty', 'TVS Jupiter', 35, 300, 1800, 'available'),
    (v_shop_id, 'bike', 'Royal Enfield Classic 350', 80, 700, 4500, 'available'),
    (v_shop_id, 'bike', 'KTM Duke 200', 100, 900, 5500, 'available'),
    (v_shop_id, 'car', 'Maruti Swift', 150, 1200, 7000, 'available')
  ON CONFLICT DO NOTHING;

  -- =====================
  -- 4. Create a few sample shared rides
  -- =====================
  INSERT INTO public.cab_rides (driver_id, route_from, route_to, departure_time, total_seats, available_seats, price_per_seat, status, created_by) VALUES
    (v_user_id, 'MUJ Main Gate', 'Jaipur Railway Station', NOW() + INTERVAL '2 hours', 4, 3, 120, 'open', v_user_id),
    (v_user_id, 'MUJ Main Gate', 'Jaipur Airport', NOW() + INTERVAL '4 hours', 4, 2, 200, 'open', v_user_id),
    (NULL, 'Jaipur Railway Station', 'MUJ Main Gate', NOW() + INTERVAL '6 hours', 4, 4, 100, 'open', v_user_id)
  ON CONFLICT DO NOTHING;

  RAISE NOTICE 'Seed data created successfully for user: %', v_user_id;
END $$;
