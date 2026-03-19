-- =============================================
-- SEED DATA — Test properties near MUJ
-- Run this in Supabase SQL Editor after creating tables
-- =============================================

-- We need a valid owner_id from profiles. Let's use the first admin/user we find.
-- If this fails, replace the owner_id with a real profile UUID from your profiles table.

DO $$
DECLARE
  v_owner_id UUID;
  v_prop1 UUID;
  v_prop2 UUID;
  v_prop3 UUID;
  v_prop4 UUID;
  v_prop5 UUID;
  v_prop6 UUID;
BEGIN
  -- Get first available profile as the property owner
  SELECT id INTO v_owner_id FROM public.profiles LIMIT 1;
  
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'No profiles found. Create at least one user first.';
  END IF;

  -- Property 1: Boys Hostel
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly, price_daily,
    security_deposit, location, area, city, gender_preference, furnishing, room_type,
    amenity_ac, amenity_wifi, amenity_laundry, amenity_food, amenity_parking,
    amenity_security, amenity_power_backup,
    nearby_landmarks, house_rules, is_active, is_featured, is_verified,
    contact_phone, contact_whatsapp
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'Sunrise Boys Hostel',
    'Modern boys hostel just 5 minutes from MUJ main gate. Spacious rooms with attached bathrooms, high-speed WiFi, and homestyle meals included. Perfect for students who want comfort close to campus.',
    'hostel', 8500, 500, 5000,
    'Near MUJ Main Gate, Dehmi Kalan', 'Jaipur-Ajmer Highway', 'Jaipur',
    'boys', 'furnished', 'double',
    true, true, true, true, false, true, true,
    ARRAY['MUJ Main Gate (5 min)', 'D-Mart (10 min)', 'Jaipur-Ajmer Highway'],
    ARRAY['No smoking inside rooms', 'Gate closes at 11 PM', 'Visitors allowed till 8 PM'],
    true, true, true,
    '+919876543210', '919876543210'
  ) RETURNING id INTO v_prop1;

  -- Property 2: Girls PG
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly,
    security_deposit, location, area, city, gender_preference, furnishing, room_type,
    amenity_ac, amenity_wifi, amenity_laundry, amenity_food, amenity_parking,
    amenity_security, amenity_power_backup,
    nearby_landmarks, house_rules, is_active, is_featured, is_verified,
    contact_phone
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'Comfort Living Girls PG',
    'Safe and secure PG for girls with home-cooked meals, laundry service, and 24/7 security. Located in a quiet residential area just 10 minutes from MUJ.',
    'pg', 7500, 8000,
    'Shanti Nagar, Near MUJ Back Gate', 'Dehmi Kalan', 'Jaipur',
    'girls', 'furnished', 'shared',
    false, true, true, true, false, true, true,
    ARRAY['MUJ Back Gate (10 min)', 'Medical Store (2 min)', 'ATM (5 min)'],
    ARRAY['No boys allowed', 'Gate closes at 9:30 PM', 'Keep common areas clean'],
    true, true, true,
    '+919812345678'
  ) RETURNING id INTO v_prop2;

  -- Property 3: 2BHK Flat
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly,
    security_deposit, location, area, city, gender_preference, furnishing, room_type,
    amenity_ac, amenity_wifi, amenity_parking, amenity_power_backup,
    nearby_landmarks, is_active, is_featured, is_verified,
    contact_phone
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'Spacious 2BHK Near MUJ',
    'Fully furnished 2BHK apartment ideal for group of students. Features a modern kitchen, balcony with greenery view, and dedicated parking. 15 minutes from MUJ campus.',
    'flat', 15000, 25000,
    'Vatika Township, Ajmer Road', 'Vatika', 'Jaipur',
    'co-ed', 'furnished', 'single',
    true, true, true, true,
    ARRAY['MUJ (15 min)', 'Vatika Market (5 min)', 'Hospital (10 min)'],
    true, true, false,
    '+919898765432'
  ) RETURNING id INTO v_prop3;

  -- Property 4: Short Stay / Airbnb
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly, price_daily,
    security_deposit, location, area, city, gender_preference, furnishing, room_type,
    amenity_ac, amenity_wifi, amenity_parking,
    nearby_landmarks, is_active, is_featured, is_verified,
    contact_phone, contact_whatsapp
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'Cozy Studio — Daily & Weekly',
    'Perfect for visiting parents or short-term stays. Clean, air-conditioned studio with kitchenette, fast WiFi, and parking. Available daily and weekly.',
    'airbnb', 12000, 800, 2000,
    'C-Scheme, Central Jaipur', 'C-Scheme', 'Jaipur',
    'co-ed', 'furnished', 'single',
    true, true, true,
    ARRAY['C-Scheme Market (2 min)', 'Jaipur Railway Station (15 min)', 'MUJ (30 min)'],
    true, false, false,
    '+919845612378', '919845612378'
  ) RETURNING id INTO v_prop4;

  -- Property 5: Budget Hostel
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly,
    security_deposit, location, area, city, gender_preference, furnishing, room_type,
    amenity_wifi, amenity_food, amenity_security,
    nearby_landmarks, house_rules, is_active, is_verified,
    contact_phone
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'MUJ Scholars Hostel',
    'Affordable co-ed hostel with basic amenities. Includes breakfast and dinner. Great for budget-conscious students who just need a clean, safe place to stay.',
    'hostel', 5500, 3000,
    'Village Road, Dehmi Kalan', 'Dehmi Kalan', 'Jaipur',
    'co-ed', 'semi', 'shared',
    true, true, true,
    ARRAY['MUJ Main Gate (8 min)', 'Local Market (3 min)'],
    ARRAY['No loud music after 10 PM', 'Maintain cleanliness', 'ID required at entry'],
    true, true,
    '+919800112233'
  ) RETURNING id INTO v_prop5;

  -- Property 6: Hotel
  INSERT INTO public.properties (
    id, owner_id, title, description, property_type, price_monthly, price_daily,
    location, area, city, gender_preference, furnishing, room_type,
    amenity_ac, amenity_wifi, amenity_parking, amenity_gym, amenity_laundry,
    amenity_security, amenity_power_backup,
    nearby_landmarks, is_active, is_featured, is_verified,
    contact_phone
  ) VALUES (
    gen_random_uuid(), v_owner_id,
    'Hotel Grand Malviya',
    'Premium hotel with all modern amenities. Gym, room service, laundry, and 24/7 power backup. Ideal for parents visiting or corporate stays.',
    'hotel', 35000, 2500,
    'Malviya Nagar, Jaipur', 'Malviya Nagar', 'Jaipur',
    'co-ed', 'furnished', 'single',
    true, true, true, true, true, true, true,
    ARRAY['Malviya Nagar Metro (5 min)', 'World Trade Park (10 min)', 'MUJ (25 min)'],
    true, true, true,
    '+919811223344'
  ) RETURNING id INTO v_prop6;

  -- Add images for each property
  INSERT INTO public.property_images (property_id, image_url, display_order) VALUES
    (v_prop1, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&h=600&fit=crop', 0),
    (v_prop1, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&h=600&fit=crop', 1),
    (v_prop2, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&h=600&fit=crop', 0),
    (v_prop2, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop', 1),
    (v_prop3, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop', 0),
    (v_prop3, 'https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?w=800&h=600&fit=crop', 1),
    (v_prop4, 'https://images.unsplash.com/photo-1501183638710-841dd1904471?w=800&h=600&fit=crop', 0),
    (v_prop5, 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=600&fit=crop', 0),
    (v_prop5, 'https://images.unsplash.com/photo-1595846519845-68e298c2edd8?w=800&h=600&fit=crop', 1),
    (v_prop6, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop', 0),
    (v_prop6, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop', 1),
    (v_prop6, 'https://images.unsplash.com/photo-1590490360182-c33d955c4644?w=800&h=600&fit=crop', 2);

  RAISE NOTICE 'Seeded 6 properties with images successfully!';
END $$;
