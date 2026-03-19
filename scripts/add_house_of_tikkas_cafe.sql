-- =====================================================
-- ADD HOUSE OF TIKKA'S CAFE
-- =====================================================
-- "Curry-Ously Tasty" - Experience the Richness and Elegance of Tandoori Delicacies
-- Three sub-brands under one roof:
--   1. House of Tikka's (Tandoori, Non-Veg Mains, Chinese, Combos)
--   2. House of Chaat's (Chaats, Snacks, Street Food)
--   3. House of Dosa's (South Indian - Dosa, Idli, Uttapam)
-- Phone: 9871554348, 8800392871
-- Hours: 9:00 AM - 11:00 PM
-- Minimum Order: ₹200
-- =====================================================

DO $$
DECLARE
    v_cafe_id UUID;
BEGIN
    -- Check if House of Tikka's cafe exists
    SELECT id INTO v_cafe_id FROM public.cafes
    WHERE LOWER(name) LIKE '%house%tikka%' OR slug = 'houseoftikkas';

    -- If cafe doesn't exist, create it
    IF v_cafe_id IS NULL THEN
        INSERT INTO public.cafes (
            id, name, slug, type, description, location, phone, hours,
            image_url, accepting_orders, accept_delivery_orders, accept_table_orders,
            priority, location_scope, is_active, created_at, updated_at
        ) VALUES (
            gen_random_uuid(),
            'House of Tikka''s',
            'houseoftikkas',
            'Restaurant',
            'Curry-Ously Tasty! Experience the Richness and Elegance of Tandoori Delicacies. Three brands under one roof — House of Tikka''s (tandoori & non-veg mains), House of Chaat''s (street food & snacks), and House of Dosa''s (South Indian). Special birthday discounts with valid ID. 10% off on orders above ₹2000.',
            'Near Manipal University, Jaipur, Rajasthan',
            '9871554348',
            '9:00 AM - 11:00 PM',
            'https://ik.imagekit.io/foodclub/Cafe/House%20Of%20Tikkas/2152002832.jpg',
            true,
            true,
            false,
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );

        SELECT id INTO v_cafe_id FROM public.cafes WHERE slug = 'houseoftikkas';
        RAISE NOTICE '✅ Created House of Tikka''s cafe: %', v_cafe_id;
    ELSE
        UPDATE public.cafes
        SET
            name = 'House of Tikka''s',
            slug = 'houseoftikkas',
            type = 'Restaurant',
            description = 'Curry-Ously Tasty! Experience the Richness and Elegance of Tandoori Delicacies. Three brands under one roof — House of Tikka''s (tandoori & non-veg mains), House of Chaat''s (street food & snacks), and House of Dosa''s (South Indian). Special birthday discounts with valid ID. 10% off on orders above ₹2000.',
            location = 'Near Manipal University, Jaipur, Rajasthan',
            phone = '9871554348',
            hours = '9:00 AM - 11:00 PM',
            image_url = 'https://ik.imagekit.io/foodclub/Cafe/House%20Of%20Tikkas/2152002832.jpg',
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = v_cafe_id;
        RAISE NOTICE '✅ Updated existing House of Tikka''s cafe: %', v_cafe_id;
    END IF;

    -- Clear existing menu items
    DELETE FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE '🗑️ Cleared existing menu items';

    -- =====================================================
    -- SWAD KA CHATKARA (Paranthas & Starters)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Tandoori Parantha', 'Aloo, Pyaaz, Gobhi, Mooli with Curd', 100, 'Swad Ka Chatkara', true, true),
    (v_cafe_id, 'Paneer Paratha', NULL, 125, 'Swad Ka Chatkara', true, true),
    (v_cafe_id, 'Dahi Ke Sholey (2 Piece)', NULL, 120, 'Swad Ka Chatkara', true, true),
    (v_cafe_id, 'Pasta Arrabiata (Red/White Sauce)', NULL, 150, 'Swad Ka Chatkara', true, true),
    (v_cafe_id, 'Chilli Mushroom', NULL, 175, 'Swad Ka Chatkara', true, true),
    (v_cafe_id, 'Keema Samosa (1 Piece)', NULL, 65, 'Swad Ka Chatkara', true, false);

    -- =====================================================
    -- CHOICE OF EGGS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Boiled Eggs (2 Nos)', NULL, 50, 'Choice of Eggs', true, false),
    (v_cafe_id, 'Half Fry Eggs (2 Nos)', 'With 2 slices of bread', 50, 'Choice of Eggs', true, false),
    (v_cafe_id, 'Spanish Omelette (3 Nos)', 'Mushroom & Cheese with 2 slices of bread', 150, 'Choice of Eggs', true, false),
    (v_cafe_id, 'Masala Omelette (3 Nos)', 'With 2 slices of bread', 80, 'Choice of Eggs', true, false),
    (v_cafe_id, 'Egg Parantha (2 Nos)', NULL, 120, 'Choice of Eggs', true, false),
    (v_cafe_id, 'Egg Roll (Single Egg)', NULL, 125, 'Choice of Eggs', true, false);

    -- =====================================================
    -- ROLLS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Chicken Seekh Wrap', 'Fresh Prantha with Single Egg', 199, 'Rolls', true, false),
    (v_cafe_id, 'Chicken Tikka Roll', 'Chicken Tikka / Malai Tikka / Achari Chicken Roll', 199, 'Rolls', true, false),
    (v_cafe_id, 'Mutton Seekh Wrap', 'Fresh Prantha / Roomali', 250, 'Rolls', true, false);

    -- =====================================================
    -- DESI PROTEIN - TIKKA & ROLLS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Paneer Tikka', NULL, 250, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Achari Paneer', NULL, 250, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Chilli Paneer Tikka', NULL, 225, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Paneer Roll', NULL, 210, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Malai Chaap Roll', NULL, 210, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Tandoori Soya Chaap Tikka', NULL, 210, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Achari Chaap Tikka', NULL, 210, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Angara Chaap Tikka', NULL, 210, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Malai Chaap Tikka', NULL, 225, 'Desi Protein - Tikka & Rolls', true, true),
    (v_cafe_id, 'Mushroom Tikka', NULL, 250, 'Desi Protein - Tikka & Rolls', true, true);

    -- =====================================================
    -- CHING BHAI - CHINESE
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Honey Chilli Potato', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Crispy Corn', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Veg Manchurian (Dry/Gravy)', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Garlic Chicken (Dry/Gravy)', NULL, 250, 'Chinese', true, false),
    (v_cafe_id, 'Chilli Chicken (Dry/Gravy)', NULL, 250, 'Chinese', true, false),
    (v_cafe_id, 'Lemon Chicken (Dry/Gravy)', NULL, 250, 'Chinese', true, false),
    (v_cafe_id, 'Drums of Heaven', NULL, 275, 'Chinese', true, false),
    (v_cafe_id, 'Lollipop Chicken', NULL, 275, 'Chinese', true, false),
    (v_cafe_id, 'Garlic Noodle/Rice', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Singapore Noodle/Rice', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Hakka Noodle', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Schezwan Noodle', NULL, 125, 'Chinese', true, true),
    (v_cafe_id, 'Egg Noodle/Rice', NULL, 150, 'Chinese', true, false),
    (v_cafe_id, 'Singapore Chicken Noodle/Rice', NULL, 199, 'Chinese', true, false),
    (v_cafe_id, 'Chicken Schezwan Noodle/Rice', NULL, 199, 'Chinese', true, false),
    (v_cafe_id, 'Chicken Garlic Noodle/Rice', NULL, 199, 'Chinese', true, false);

    -- =====================================================
    -- CHOTI BHOOKH - COMBO
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Choley Chawal Combo', 'Choley Chawal / Plain Parantha + Masala Onion + Soft Drink', 185, 'Combos', true, true),
    (v_cafe_id, 'Paneer Butter Masala Combo', 'With Rice / 2 Lachcha Parantha + Masala Onion + Soft Drink', 250, 'Combos', true, true),
    (v_cafe_id, 'Veg Manchurian Combo', 'Veg Manchurian + Fried Rice/Noodle + Soft Drink', 185, 'Combos', true, true),
    (v_cafe_id, 'Chilli Paneer Combo', 'Chilli Paneer + Fried Rice/Noodle + Soft Drink', 250, 'Combos', true, true),
    (v_cafe_id, 'Butter Chicken Combo', 'Butter Chicken + 2 Baby Butter Naan + Soft Drink', 275, 'Combos', true, false),
    (v_cafe_id, 'Quarter Chicken Curry Combo', 'Quarter Chicken Curry + 2 Tawa Parantha + Soft Drink', 250, 'Combos', true, false),
    (v_cafe_id, 'Chicken Fried Rice Combo', 'Chicken Fried Rice with Manchurian Gravy + Soft Drink', 250, 'Combos', true, false),
    (v_cafe_id, 'Egg Fried Rice Combo', 'Egg Fried Rice with Manchurian Gravy + Soft Drink', 199, 'Combos', true, false);

    -- =====================================================
    -- TANDOORI SHOLEY
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Chicken Tikka (Half)', NULL, 315, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Tikka (Full)', NULL, 499, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Wings (BBQ Sauce - 5 Pcs)', NULL, 285, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Lasuni Tikka (Half)', NULL, 299, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Lasuni Tikka (Full)', NULL, 499, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Afghani Tikka (Half)', NULL, 299, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Afghani Tikka (Full)', NULL, 499, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Tandoori Chicken (Half)', NULL, 315, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Tandoori Chicken (Full)', NULL, 499, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Seekh (2 Pcs)', NULL, 299, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Crumb Fried Chicken (Half)', NULL, 315, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Crumb Fried Chicken (Full)', NULL, 499, 'Tandoori Sholey', true, false),
    (v_cafe_id, 'Chicken Pakoda (Boneless)', NULL, 499, 'Tandoori Sholey', true, false);

    -- =====================================================
    -- RICE / BIRYANI (Served with Raita/Salan)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Steamed Rice', NULL, 99, 'Rice & Biryani', true, true),
    (v_cafe_id, 'Matar Pulao', NULL, 125, 'Rice & Biryani', true, true),
    (v_cafe_id, 'Jeera Rice', NULL, 125, 'Rice & Biryani', true, true),
    (v_cafe_id, 'Veg Biryani (Hyderabadi Style)', 'Served with Raita/Salan', 175, 'Rice & Biryani', true, true),
    (v_cafe_id, 'Spicy Paneer Biryani', 'Served with Raita/Salan', 250, 'Rice & Biryani', true, true),
    (v_cafe_id, 'Chicken Biryani', 'Served with Raita/Salan', 275, 'Rice & Biryani', true, false),
    (v_cafe_id, 'Mutton Biryani', 'Served with Raita/Salan', 300, 'Rice & Biryani', true, false),
    (v_cafe_id, 'Egg Biryani', 'Served with Raita/Salan', 199, 'Rice & Biryani', true, false);

    -- =====================================================
    -- VEG MAIN
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Kadhai Paneer', NULL, 250, 'Veg Main Course', true, true),
    (v_cafe_id, 'Matar Paneer', NULL, 250, 'Veg Main Course', true, true),
    (v_cafe_id, 'Paneer Butter Masala', NULL, 250, 'Veg Main Course', true, true),
    (v_cafe_id, 'Tawa Paneer', NULL, 250, 'Veg Main Course', true, true),
    (v_cafe_id, 'Chana Dal Tadka', NULL, 185, 'Veg Main Course', true, true),
    (v_cafe_id, 'Pindi Choley Rasmisse', NULL, 185, 'Veg Main Course', true, true),
    (v_cafe_id, 'Soya Chaap Masala (Spicy)', NULL, 185, 'Veg Main Course', true, true),
    (v_cafe_id, 'Jeera Aloo / Hing Waley', NULL, 150, 'Veg Main Course', true, true);

    -- =====================================================
    -- NON VEG MAIN
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Egg Curry', NULL, 199, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Butter Chicken Chef''s Special (Half)', NULL, 365, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Butter Chicken Chef''s Special (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Kadai Chicken (Half)', NULL, 365, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Kadai Chicken (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Kali Mirch (Half)', NULL, 365, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Kali Mirch (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Seekh Kebab (Half)', NULL, 365, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Seekh Kebab (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Curry Home Style (Half)', NULL, 320, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Curry Home Style (Full)', NULL, 499, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Handi Chicken Chef Special (Half)', NULL, 375, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Handi Chicken Chef Special (Full)', NULL, 625, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Rara (Half)', NULL, 385, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Chicken Rara (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Changezi Chicken (Half)', NULL, 375, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Changezi Chicken (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Tawa Chicken (Half)', NULL, 375, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Tawa Chicken (Full)', NULL, 599, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Lal Maans (Half)', NULL, 399, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Lal Maans (Full)', NULL, 625, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Mutton Curry (Half)', NULL, 399, 'Non Veg Main Course', true, false),
    (v_cafe_id, 'Mutton Curry (Full)', NULL, 625, 'Non Veg Main Course', true, false);

    -- =====================================================
    -- ASSORTED BREADS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Butter Naan', NULL, 35, 'Breads', true, true),
    (v_cafe_id, 'Plain Naan', NULL, 30, 'Breads', true, true),
    (v_cafe_id, 'Garlic Naan', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Pudina Naan', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Bullet Naan (Chilli Naan)', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Tandoori Roti', NULL, 15, 'Breads', true, true),
    (v_cafe_id, 'Butter Tandoori Roti', NULL, 20, 'Breads', true, true),
    (v_cafe_id, 'Lachcha Paratha', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Missi Roti', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Makki Roti', NULL, 50, 'Breads', true, true),
    (v_cafe_id, 'Tawa Roti', NULL, 10, 'Breads', true, true),
    (v_cafe_id, 'Butter Tawa Roti', NULL, 15, 'Breads', true, true),
    (v_cafe_id, 'Tawa Paratha', NULL, 30, 'Breads', true, true),
    (v_cafe_id, 'Keema Naan', NULL, 60, 'Breads', true, false);

    -- =====================================================
    -- HOUSE OF CHAAT'S - CHAATS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Papdi Chaat (6 Pc)', NULL, 70, 'Chaats', true, true),
    (v_cafe_id, 'Aloo Chaat', NULL, 60, 'Chaats', true, true),
    (v_cafe_id, 'Bhalla Chaat', NULL, 60, 'Chaats', true, true),
    (v_cafe_id, 'Samosa Chaat', NULL, 40, 'Chaats', true, true),
    (v_cafe_id, 'Nachos Chaat', NULL, 80, 'Chaats', true, true),
    (v_cafe_id, 'Corn Chaat', NULL, 80, 'Chaats', true, true),
    (v_cafe_id, 'Kabuli Chana Chaat', NULL, 80, 'Chaats', true, true);

    -- =====================================================
    -- HOUSE OF CHAAT'S - SNACKS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Samosa', NULL, 22, 'Snacks', true, true),
    (v_cafe_id, 'Pav Bhaji', NULL, 75, 'Snacks', true, true),
    (v_cafe_id, 'Aloo Tikki', NULL, 60, 'Snacks', true, true),
    (v_cafe_id, 'Bread Pakoda with Paneer', NULL, 30, 'Snacks', true, true),
    (v_cafe_id, 'Paneer Pakoda', NULL, 199, 'Snacks', true, true),
    (v_cafe_id, 'Mix Veg Pakoda', NULL, 100, 'Snacks', true, true),
    (v_cafe_id, 'Veg Noodles', NULL, 75, 'Snacks', true, true),
    (v_cafe_id, 'Chole Bhature', NULL, 100, 'Snacks', true, true),
    (v_cafe_id, 'Puri Chole (5 Pc)', NULL, 80, 'Snacks', true, true),
    (v_cafe_id, 'Hot Jalebi (250 gm)', NULL, 99, 'Snacks', true, true),
    (v_cafe_id, 'Doodh Soda', NULL, 99, 'Snacks', true, true);

    -- =====================================================
    -- HOUSE OF CHAAT'S - BEVERAGES
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Sweet Lassi', NULL, 50, 'Beverages', true, true),
    (v_cafe_id, 'Salted Lassi', NULL, 40, 'Beverages', true, true);

    -- =====================================================
    -- HOUSE OF DOSA'S - DOSAS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Dosa', NULL, 60, 'Dosas', true, true),
    (v_cafe_id, 'Masala Dosa', NULL, 75, 'Dosas', true, true),
    (v_cafe_id, 'Plain Butter Dosa', NULL, 70, 'Dosas', true, true),
    (v_cafe_id, 'Masala Butter Dosa', NULL, 80, 'Dosas', true, true),
    (v_cafe_id, 'Onion Dosa', NULL, 70, 'Dosas', true, true),
    (v_cafe_id, 'Mysore Masala Dosa', NULL, 75, 'Dosas', true, true),
    (v_cafe_id, 'Paneer Masala Dosa', NULL, 99, 'Dosas', true, true),
    (v_cafe_id, 'Paneer Butter Masala Dosa', NULL, 110, 'Dosas', true, true),
    (v_cafe_id, 'Cheese Dosa', NULL, 99, 'Dosas', true, true),
    (v_cafe_id, 'Cheese Masala Dosa', NULL, 110, 'Dosas', true, true);

    -- =====================================================
    -- HOUSE OF DOSA'S - IDLI
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Idli', NULL, 60, 'Idli & Vada', true, true),
    (v_cafe_id, 'Masala / Fried Idli', NULL, 80, 'Idli & Vada', true, true),
    (v_cafe_id, 'Idli Sambar', NULL, 70, 'Idli & Vada', true, true),
    (v_cafe_id, 'Butter Fried Idli', NULL, 80, 'Idli & Vada', true, true),
    (v_cafe_id, 'Veg Masala Idli', NULL, 90, 'Idli & Vada', true, true),
    (v_cafe_id, 'Medu Vada', NULL, 70, 'Idli & Vada', true, true);

    -- =====================================================
    -- HOUSE OF DOSA'S - UTTAPAM
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Uttapam', NULL, 50, 'Uttapam', true, true),
    (v_cafe_id, 'Onion Uttapam', NULL, 60, 'Uttapam', true, true),
    (v_cafe_id, 'Paneer Uttapam', NULL, 99, 'Uttapam', true, true),
    (v_cafe_id, 'Cheese Uttapam', NULL, 110, 'Uttapam', true, true),
    (v_cafe_id, 'Paneer Cheese Uttapam', NULL, 125, 'Uttapam', true, true),
    (v_cafe_id, 'Butter Cheese Masala Uttapam', NULL, 125, 'Uttapam', true, true);

    -- =====================================================
    -- HOUSE OF DOSA'S - PARATHAS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Aloo Paratha (2 Pc)', 'Aloo, Aloo Pyaj, Gobhi', 100, 'Parathas', true, true),
    (v_cafe_id, 'Paneer Paratha (2 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Onion Paratha (2 Pc)', NULL, 100, 'Parathas', true, true),
    (v_cafe_id, 'Gobhi Paratha (2 Pc)', NULL, 100, 'Parathas', true, true),
    (v_cafe_id, 'Kerala Paratha (2 Pc)', NULL, 100, 'Parathas', true, true),
    (v_cafe_id, 'Cheese Paratha (2 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Mix Paratha (2 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Amritsari Kulcha - Aloo (3 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Amritsari Kulcha - Paneer (3 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Amritsari Kulcha - Onion (3 Pc)', NULL, 125, 'Parathas', true, true),
    (v_cafe_id, 'Amritsari Kulcha - Mix (3 Pc)', NULL, 125, 'Parathas', true, true);

    -- Count total items
    RAISE NOTICE '✅ House of Tikka''s cafe setup complete!';
    RAISE NOTICE '📊 Total menu items: %', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = v_cafe_id);

END $$;

-- Verify
SELECT 
    c.name as cafe_name,
    c.slug,
    COUNT(m.id) as total_items,
    COUNT(m.id) FILTER (WHERE m.is_vegetarian = true) as veg_items,
    COUNT(m.id) FILTER (WHERE m.is_vegetarian = false) as non_veg_items
FROM public.cafes c
LEFT JOIN public.menu_items m ON m.cafe_id = c.id
WHERE c.slug = 'houseoftikkas'
GROUP BY c.name, c.slug;

