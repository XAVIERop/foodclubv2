-- =============================================
-- CIRCL MOVE — Full Dummy Data
-- Run this in the Supabase SQL Editor
-- Creates multiple drivers, rental shops, vehicles,
-- shared rides, and sample bookings
-- =============================================

DO $$
DECLARE
  v_users UUID[];
  v_user1 UUID;
  v_user2 UUID;
  v_user3 UUID;
  v_user4 UUID;
  v_user5 UUID;
  v_shop1_id UUID;
  v_shop2_id UUID;
  v_ride1_id UUID;
  v_ride2_id UUID;
  v_ride3_id UUID;
  v_ride4_id UUID;
  v_ride5_id UUID;
BEGIN
  -- Grab up to 5 users from existing profiles
  SELECT ARRAY(SELECT id FROM public.profiles ORDER BY created_at LIMIT 5) INTO v_users;

  IF array_length(v_users, 1) IS NULL OR array_length(v_users, 1) < 1 THEN
    RAISE NOTICE 'No users found in profiles. Skipping seed.';
    RETURN;
  END IF;

  v_user1 := v_users[1];
  v_user2 := COALESCE(v_users[2], v_users[1]);
  v_user3 := COALESCE(v_users[3], v_users[1]);
  v_user4 := COALESCE(v_users[4], v_users[1]);
  v_user5 := COALESCE(v_users[5], v_users[1]);

  -- =============================================
  -- ROLES
  -- =============================================
  INSERT INTO public.user_roles (user_id, role, is_active) VALUES
    (v_user1, 'student', true),
    (v_user1, 'driver', true),
    (v_user2, 'student', true),
    (v_user2, 'driver', true),
    (v_user3, 'student', true),
    (v_user3, 'driver', true),
    (v_user4, 'student', true),
    (v_user4, 'rental_owner', true),
    (v_user5, 'student', true),
    (v_user5, 'rental_owner', true)
  ON CONFLICT (user_id, role) DO UPDATE SET is_active = true;

  -- =============================================
  -- DRIVER PROFILES (3 drivers)
  -- =============================================
  INSERT INTO public.driver_profiles (
    user_id, vehicle_type, vehicle_model, vehicle_number,
    rating, total_rides, is_online, accepting_rides,
    price_per_km, base_fare, shared_ride_seats,
    current_latitude, current_longitude
  ) VALUES
    (v_user1, 'auto', 'Bajaj RE Compact', 'RJ 14 AB 1234',
     4.80, 152, true, true, 12.00, 30.00, 3,
     26.8430, 75.5650),
    (v_user2, 'car', 'Maruti Swift Dzire', 'RJ 14 CD 5678',
     4.60, 89, true, true, 15.00, 50.00, 4,
     26.8450, 75.5670),
    (v_user3, 'bike', 'Honda Shine SP', 'RJ 14 EF 9012',
     4.90, 210, false, true, 8.00, 20.00, 1,
     26.8410, 75.5630)
  ON CONFLICT (user_id) DO UPDATE SET
    is_online = EXCLUDED.is_online,
    accepting_rides = EXCLUDED.accepting_rides,
    rating = EXCLUDED.rating,
    total_rides = EXCLUDED.total_rides;

  -- =============================================
  -- RENTAL SHOPS (2 shops)
  -- =============================================
  INSERT INTO public.rental_shops (user_id, shop_name, rating) VALUES
    (v_user4, 'Campus Wheels', 4.70),
    (v_user5, 'MUJ Bike Zone', 4.50)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT id INTO v_shop1_id FROM public.rental_shops WHERE user_id = v_user4;
  SELECT id INTO v_shop2_id FROM public.rental_shops WHERE user_id = v_user5;

  -- =============================================
  -- RENTAL VEHICLES (10 vehicles across 2 shops)
  -- =============================================
  -- Shop 1: Campus Wheels
  INSERT INTO public.rental_vehicles (shop_id, vehicle_type, model, hourly_rate, daily_rate, weekly_rate, availability, features) VALUES
    (v_shop1_id, 'scooty', 'Honda Activa 6G', 40, 350, 2000, 'available', 'Self-start, USB charger, helmet included'),
    (v_shop1_id, 'scooty', 'TVS Jupiter', 35, 300, 1800, 'available', 'Light weight, great mileage, helmet included'),
    (v_shop1_id, 'bike', 'Royal Enfield Classic 350', 80, 700, 4500, 'available', 'Cruise control vibes, great for highway'),
    (v_shop1_id, 'bike', 'KTM Duke 200', 100, 900, 5500, 'available', 'Sporty, fast, ABS brakes'),
    (v_shop1_id, 'car', 'Maruti Swift', 150, 1200, 7000, 'available', 'AC, Bluetooth, 5-seater, fuel efficient');

  -- Shop 2: MUJ Bike Zone
  IF v_shop2_id IS NOT NULL AND v_shop2_id != v_shop1_id THEN
    INSERT INTO public.rental_vehicles (shop_id, vehicle_type, model, hourly_rate, daily_rate, weekly_rate, availability, features) VALUES
      (v_shop2_id, 'scooty', 'Suzuki Access 125', 45, 380, 2200, 'available', 'Powerful engine, spacious storage'),
      (v_shop2_id, 'scooty', 'Honda Dio', 30, 280, 1600, 'available', 'Compact, easy to ride, stylish'),
      (v_shop2_id, 'bike', 'Bajaj Pulsar NS200', 70, 600, 3800, 'available', 'Liquid cooled, perimeter frame'),
      (v_shop2_id, 'bike', 'Yamaha FZ V3', 60, 500, 3200, 'available', 'Smooth ride, great looks'),
      (v_shop2_id, 'car', 'Hyundai i20', 180, 1500, 8500, 'available', 'Premium hatch, sunroof, automatic AC');
  END IF;

  -- =============================================
  -- SHARED RIDES (5 upcoming rides)
  -- =============================================
  INSERT INTO public.cab_rides (id, driver_id, route_from, route_to, departure_time, total_seats, available_seats, price_per_seat, status, created_by)
  VALUES
    (gen_random_uuid(), v_user1, 'MUJ Main Gate', 'Jaipur Railway Station', NOW() + INTERVAL '2 hours', 4, 3, 120, 'open', v_user1),
    (gen_random_uuid(), v_user2, 'MUJ Main Gate', 'Jaipur Airport', NOW() + INTERVAL '5 hours', 4, 2, 250, 'open', v_user2),
    (gen_random_uuid(), NULL, 'Jaipur Railway Station', 'MUJ Main Gate', NOW() + INTERVAL '8 hours', 4, 4, 100, 'open', v_user3),
    (gen_random_uuid(), v_user1, 'MUJ Main Gate', 'Ajmer', NOW() + INTERVAL '1 day', 3, 3, 350, 'open', v_user1),
    (gen_random_uuid(), NULL, 'MUJ Main Gate', 'Sanganer Metro', NOW() + INTERVAL '3 hours', 4, 4, 60, 'open', v_user5);

  -- Get ride IDs for bookings
  SELECT id INTO v_ride1_id FROM public.cab_rides WHERE route_to = 'Jaipur Railway Station' AND status = 'open' ORDER BY created_at DESC LIMIT 1;
  SELECT id INTO v_ride2_id FROM public.cab_rides WHERE route_to = 'Jaipur Airport' AND status = 'open' ORDER BY created_at DESC LIMIT 1;

  -- =============================================
  -- SAMPLE BOOKINGS on shared rides
  -- =============================================
  IF v_ride1_id IS NOT NULL THEN
    INSERT INTO public.cab_bookings (ride_id, student_id, seats_booked, pickup_location, dropoff_location) VALUES
      (v_ride1_id, v_user3, 1, 'MUJ Main Gate', 'Jaipur Railway Station');
    UPDATE public.cab_rides SET available_seats = available_seats - 1 WHERE id = v_ride1_id;
  END IF;

  IF v_ride2_id IS NOT NULL THEN
    INSERT INTO public.cab_bookings (ride_id, student_id, seats_booked, pickup_location, dropoff_location) VALUES
      (v_ride2_id, v_user4, 1, 'MUJ Main Gate', 'Jaipur Airport'),
      (v_ride2_id, v_user5, 1, 'MUJ Main Gate', 'Jaipur Airport');
    UPDATE public.cab_rides SET available_seats = available_seats - 2 WHERE id = v_ride2_id;
  END IF;

  -- =============================================
  -- PAST COMPLETED SOLO RIDES (for ride history)
  -- =============================================
  INSERT INTO public.on_demand_cabs (
    student_id, driver_id, pickup_location, drop_location,
    price, status, distance_km, created_at, accepted_at, completed_at
  ) VALUES
    (v_user3, v_user1, 'MUJ Main Gate', 'Jaipur Railway Station',
     280, 'completed', 23.5, NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '5 min', NOW() - INTERVAL '3 days' + INTERVAL '45 min'),
    (v_user4, v_user2, 'MUJ B5 Block', 'C-Scheme, Jaipur',
     350, 'completed', 28.0, NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days' + INTERVAL '3 min', NOW() - INTERVAL '5 days' + INTERVAL '55 min'),
    (v_user5, v_user1, 'Jaipur Airport', 'MUJ Main Gate',
     450, 'completed', 35.0, NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days' + INTERVAL '8 min', NOW() - INTERVAL '7 days' + INTERVAL '70 min'),
    (v_user3, v_user3, 'MUJ Main Gate', 'Mansarovar Metro',
     150, 'completed', 12.0, NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '4 min', NOW() - INTERVAL '10 days' + INTERVAL '25 min'),
    (v_user4, v_user1, 'MUJ Main Gate', 'World Trade Park',
     320, 'completed', 25.0, NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days' + INTERVAL '6 min', NOW() - INTERVAL '14 days' + INTERVAL '50 min');

  -- =============================================
  -- DRIVER RATINGS
  -- =============================================
  INSERT INTO public.driver_ratings (driver_id, student_id, ride_id, ride_type, rating, review) VALUES
    (v_user1, v_user3, gen_random_uuid(), 'solo', 5, 'Great driver, very punctual!'),
    (v_user1, v_user4, gen_random_uuid(), 'solo', 5, 'Safe driving, clean auto'),
    (v_user1, v_user5, gen_random_uuid(), 'solo', 4, 'Good ride, took a slightly longer route'),
    (v_user2, v_user4, gen_random_uuid(), 'solo', 5, 'Comfortable car, smooth ride'),
    (v_user2, v_user3, gen_random_uuid(), 'shared', 4, 'Nice experience, affordable'),
    (v_user3, v_user5, gen_random_uuid(), 'solo', 5, 'Fast bike ride, loved it');

  -- Update driver rating averages
  PERFORM update_driver_rating(v_user1);
  PERFORM update_driver_rating(v_user2);
  PERFORM update_driver_rating(v_user3);

  -- =============================================
  -- SAMPLE RENTAL BOOKINGS (past)
  -- =============================================
  INSERT INTO public.rental_bookings (vehicle_id, student_id, start_date, end_date, total_price, status)
  SELECT
    rv.id, v_user3,
    NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days',
    rv.daily_rate, 'completed'
  FROM public.rental_vehicles rv
  WHERE rv.shop_id = v_shop1_id AND rv.model = 'Honda Activa 6G'
  LIMIT 1;

  INSERT INTO public.rental_bookings (vehicle_id, student_id, start_date, end_date, total_price, status)
  SELECT
    rv.id, v_user5,
    NOW() - INTERVAL '10 days', NOW() - INTERVAL '8 days',
    rv.daily_rate * 2, 'completed'
  FROM public.rental_vehicles rv
  WHERE rv.shop_id = v_shop1_id AND rv.model = 'KTM Duke 200'
  LIMIT 1;

  RAISE NOTICE '✅ Full seed data created!';
  RAISE NOTICE '   Drivers: % (auto), % (car), % (bike)', v_user1, v_user2, v_user3;
  RAISE NOTICE '   Rental shops: Campus Wheels (%), MUJ Bike Zone (%)', v_user4, v_user5;
  RAISE NOTICE '   Shared rides: 5 upcoming, Solo rides: 5 completed';
  RAISE NOTICE '   Rental vehicles: 10, Rental bookings: 2 completed';
  RAISE NOTICE '   Driver ratings: 6 reviews';
END $$;
