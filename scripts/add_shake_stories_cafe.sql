-- =====================================================
-- ADD SHAKE STORIES CAFE & RESTAURANT
-- =====================================================
-- This script adds Shake Stories as an off-campus cafe
-- and adds all menu items based on the provided menu
-- Location: Tejasvi Colony, Near Manipal University, Jaipur
-- Phone: 9928009260 / 9887207707
-- Night Delivery till 2AM
-- =====================================================

DO $$
DECLARE
    v_cafe_id UUID;
    v_count INTEGER;
    rec RECORD;
BEGIN
    -- Check if Shake Stories cafe exists
    SELECT id INTO v_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%shake%stories%' OR slug = 'shakestories';

    -- If cafe doesn't exist, create it
    IF v_cafe_id IS NULL THEN
        INSERT INTO public.cafes (
            id,
            name,
            slug,
            type,
            description,
            location,
            phone,
            hours,
            image_url,
            accepting_orders,
            accept_delivery_orders,
            accept_table_orders,
            priority,
            location_scope,
            is_active,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            'Shake Stories',
            'shakestories',
            'Cafe & Restaurant',
            'Popular cafe near MUJ serving shakes, sandwiches, pizza, pasta, chaap, paranthas, Chinese food, and more. Known for their shakes and meal combos. Night delivery till 2AM!',
            'Tejasvi Colony, Near Manipal University, Jaipur, Rajasthan 303007',
            '9928009260',
            '10:00 AM - 2:00 AM',
            'https://ik.imagekit.io/foodclub/Cafe/Shake%20Stories/2148603243.jpg?updatedAt=1770735188439',
            true,
            true,
            false,
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );

        -- Get the newly created cafe ID
        SELECT id INTO v_cafe_id FROM public.cafes WHERE slug = 'shakestories';
        RAISE NOTICE '✅ Created Shake Stories cafe: %', v_cafe_id;
    ELSE
        -- Update existing cafe
        UPDATE public.cafes
        SET
            name = 'Shake Stories',
            slug = 'shakestories',
            type = 'Cafe & Restaurant',
            description = 'Popular cafe near MUJ serving shakes, sandwiches, pizza, pasta, chaap, paranthas, Chinese food, and more. Known for their shakes and meal combos. Night delivery till 2AM!',
            location = 'Tejasvi Colony, Near Manipal University, Jaipur, Rajasthan 303007',
            phone = '9928009260',
            hours = '10:00 AM - 2:00 AM',
            image_url = 'https://ik.imagekit.io/foodclub/Cafe/Shake%20Stories/2148603243.jpg?updatedAt=1770735188439',
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = v_cafe_id;
        RAISE NOTICE '✅ Updated existing Shake Stories cafe: %', v_cafe_id;
    END IF;

    -- Clear existing menu items for Shake Stories
    DELETE FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE '🗑️ Cleared existing menu items';

    -- =====================================================
    -- ROLLS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Roll', 60, 'Rolls', true, true),
    (v_cafe_id, 'Chowmein Roll', 60, 'Rolls', true, true),
    (v_cafe_id, 'Spring Roll', 70, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Roll', 90, 'Rolls', true, true),
    (v_cafe_id, 'Paneer Kaathi', 100, 'Rolls', true, true);

    -- =====================================================
    -- SANDWICH
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Sandwich', 60, 'Sandwich', true, true),
    (v_cafe_id, 'Veg Grill Sandwich', 70, 'Sandwich', true, true),
    (v_cafe_id, 'Paneer Grill Sandwich', 80, 'Sandwich', true, true),
    (v_cafe_id, 'Garlic Grill Sandwich', 80, 'Sandwich', true, true),
    (v_cafe_id, 'Bombay Sandwich', 80, 'Sandwich', true, true),
    (v_cafe_id, 'Cheese Corn Sandwich', 90, 'Sandwich', true, true),
    (v_cafe_id, 'Paneer Cheese Sandwich', 100, 'Sandwich', true, true);

    -- =====================================================
    -- MAGGI
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Maggi', 40, 'Maggi', true, true),
    (v_cafe_id, 'Veg Maggi', 50, 'Maggi', true, true),
    (v_cafe_id, 'Cheese Maggi', 60, 'Maggi', true, true),
    (v_cafe_id, 'Shezwan Maggi', 70, 'Maggi', true, true);

    -- =====================================================
    -- CHAAP (H = Half, F = Full)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Tandoori Chaap (H)', 150, 'Chaap', true, true),
    (v_cafe_id, 'Tandoori Chaap (F)', 200, 'Chaap', true, true),
    (v_cafe_id, 'Masala Chaap (H)', 160, 'Chaap', true, true),
    (v_cafe_id, 'Masala Chaap (F)', 210, 'Chaap', true, true),
    (v_cafe_id, 'Malai Chaap (H)', 160, 'Chaap', true, true),
    (v_cafe_id, 'Malai Chaap (F)', 210, 'Chaap', true, true),
    (v_cafe_id, 'Afghani Chaap (H)', 170, 'Chaap', true, true),
    (v_cafe_id, 'Afghani Chaap (F)', 210, 'Chaap', true, true),
    (v_cafe_id, 'Paneer Tikka (H)', 170, 'Chaap', true, true),
    (v_cafe_id, 'Paneer Tikka (F)', 230, 'Chaap', true, true);

    -- =====================================================
    -- PARANTHA (+20 Extra for Tandoori)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Aloo Parantha', 60, 'Parantha', true, true),
    (v_cafe_id, 'Aloo Pyaaz Parantha', 70, 'Parantha', true, true),
    (v_cafe_id, 'Aloo Cheese Parantha', 80, 'Parantha', true, true),
    (v_cafe_id, 'Paneer Parantha', 80, 'Parantha', true, true),
    (v_cafe_id, 'Paneer Pyaaz Parantha', 80, 'Parantha', true, true),
    (v_cafe_id, 'Paneer Cheese Parantha', 90, 'Parantha', true, true),
    (v_cafe_id, 'Mix Parantha', 100, 'Parantha', true, true),
    (v_cafe_id, 'Mix Cheese Parantha', 120, 'Parantha', true, true);

    -- =====================================================
    -- PIZZA (S = Small, M = Medium, L = Large)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Margherita Pizza (S)', 99, 'Pizza', true, true),
    (v_cafe_id, 'Margherita Pizza (M)', 229, 'Pizza', true, true),
    (v_cafe_id, 'Margherita Pizza (L)', 349, 'Pizza', true, true),
    (v_cafe_id, 'Tomato Pizza (S)', 109, 'Pizza', true, true),
    (v_cafe_id, 'Tomato Pizza (M)', 229, 'Pizza', true, true),
    (v_cafe_id, 'Tomato Pizza (L)', 399, 'Pizza', true, true),
    (v_cafe_id, 'Onion Pizza (S)', 109, 'Pizza', true, true),
    (v_cafe_id, 'Onion Pizza (M)', 229, 'Pizza', true, true),
    (v_cafe_id, 'Onion Pizza (L)', 399, 'Pizza', true, true),
    (v_cafe_id, 'Corn Pizza (S)', 109, 'Pizza', true, true),
    (v_cafe_id, 'Corn Pizza (M)', 229, 'Pizza', true, true),
    (v_cafe_id, 'Corn Pizza (L)', 399, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Pizza (S)', 129, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Pizza (M)', 249, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Pizza (L)', 419, 'Pizza', true, true),
    (v_cafe_id, 'OTC Pizza (S)', 139, 'Pizza', true, true),
    (v_cafe_id, 'OTC Pizza (M)', 259, 'Pizza', true, true),
    (v_cafe_id, 'OTC Pizza (L)', 429, 'Pizza', true, true),
    (v_cafe_id, 'Veggie Feast Pizza (S)', 149, 'Pizza', true, true),
    (v_cafe_id, 'Veggie Feast Pizza (M)', 269, 'Pizza', true, true),
    (v_cafe_id, 'Veggie Feast Pizza (L)', 439, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Do Pyaza Pizza (S)', 159, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Do Pyaza Pizza (M)', 279, 'Pizza', true, true),
    (v_cafe_id, 'Paneer Do Pyaza Pizza (L)', 449, 'Pizza', true, true),
    (v_cafe_id, 'Farmhouse Pizza (S)', 189, 'Pizza', true, true),
    (v_cafe_id, 'Farmhouse Pizza (M)', 329, 'Pizza', true, true),
    (v_cafe_id, 'Farmhouse Pizza (L)', 499, 'Pizza', true, true);

    -- =====================================================
    -- BREAD
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Garlic Bread', 80, 'Bread', true, true),
    (v_cafe_id, 'Stuffed Garlic Bread', 100, 'Bread', true, true);

    -- =====================================================
    -- CHINESE
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Chowmein', 60, 'Chinese', true, true),
    (v_cafe_id, 'Hakka Noodles', 70, 'Chinese', true, true),
    (v_cafe_id, 'Shezwan Noodles', 80, 'Chinese', true, true),
    (v_cafe_id, 'Chilly Potato', 80, 'Chinese', true, true),
    (v_cafe_id, 'Honey Chilly Potato', 90, 'Chinese', true, true);

    -- =====================================================
    -- PASTA
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Red Sauce Pasta', 70, 'Pasta', true, true),
    (v_cafe_id, 'White Sauce Pasta', 90, 'Pasta', true, true),
    (v_cafe_id, 'Pink Sauce Pasta', 100, 'Pasta', true, true);

    -- =====================================================
    -- PATTIES (+10 Extra for Cheese)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Aloo Patties', 20, 'Patties', true, true),
    (v_cafe_id, 'Maska Patties', 40, 'Patties', true, true),
    (v_cafe_id, 'Paneer Patties', 70, 'Patties', true, true);

    -- =====================================================
    -- FRIES
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Frendi Fries', 60, 'Fries', true, true),
    (v_cafe_id, 'Peri Peri Fries', 70, 'Fries', true, true),
    (v_cafe_id, 'Cheesy Loaded Fries', 100, 'Fries', true, true);

    -- =====================================================
    -- CHAT CORNER (+10 Extra for Cheese)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Potato Twister', 40, 'Chat Corner', true, true),
    (v_cafe_id, 'Corn Chaat', 50, 'Chat Corner', true, true),
    (v_cafe_id, 'Kurkure Chaat', 60, 'Chat Corner', true, true),
    (v_cafe_id, 'Paneer Kurkure Chaat', 150, 'Chat Corner', true, true);

    -- =====================================================
    -- SHAKES (R = Regular, L = Large)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Chocolate Shake (R)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Chocolate Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Strawberry Shake (R)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Strawberry Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Vanilla Shake (R)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Vanilla Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Butterscotch Shake (R)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Butterscotch Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Banana Shake (R)', 60, 'Shakes', true, true),
    (v_cafe_id, 'Banana Shake (L)', 100, 'Shakes', true, true),
    (v_cafe_id, 'Papaya Shake (R)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Papaya Shake (L)', 110, 'Shakes', true, true),
    (v_cafe_id, 'Pineapple Shake (R)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Pineapple Shake (L)', 110, 'Shakes', true, true),
    (v_cafe_id, 'Black Current Shake (R)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Black Current Shake (L)', 110, 'Shakes', true, true),
    (v_cafe_id, 'Mango Shake (R)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Mango Shake (L)', 120, 'Shakes', true, true),
    (v_cafe_id, 'Paan Shake (R)', 70, 'Shakes', true, true),
    (v_cafe_id, 'Paan Shake (L)', 110, 'Shakes', true, true),
    (v_cafe_id, 'Caramel Shake (R)', 80, 'Shakes', true, true),
    (v_cafe_id, 'Caramel Shake (L)', 120, 'Shakes', true, true),
    (v_cafe_id, 'Oreo Shake (R)', 80, 'Shakes', true, true),
    (v_cafe_id, 'Oreo Shake (L)', 120, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Shake (R)', 80, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Shake (L)', 120, 'Shakes', true, true);

    -- =====================================================
    -- DRINK & JUICE (R = Regular, L = Large)
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Nimbu Paani', 20, 'Drink & Juice', true, true),
    (v_cafe_id, 'Nimbu Paani (Masala)', 25, 'Drink & Juice', true, true),
    (v_cafe_id, 'Mosambi Juice', 60, 'Drink & Juice', true, true),
    (v_cafe_id, 'Orange Juice', 60, 'Drink & Juice', true, true),
    (v_cafe_id, 'Pineapple Juice', 60, 'Drink & Juice', true, true),
    (v_cafe_id, 'Mix Fruit Juice', 60, 'Drink & Juice', true, true);

    -- =====================================================
    -- BEVERAGES
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Special Chai', 20, 'Beverages', true, true),
    (v_cafe_id, 'Kullad Chai', 30, 'Beverages', true, true),
    (v_cafe_id, 'Hot Coffee', 25, 'Beverages', true, true),
    (v_cafe_id, 'Cold Coffee', 60, 'Beverages', true, true),
    (v_cafe_id, 'Cold Coffee (with Ice Cream)', 80, 'Beverages', true, true);

    -- =====================================================
    -- MEAL OFFERS & COMBOS
    -- =====================================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Meal 1 - Snack & Shake Treat', 'Any Sandwich + Peri Peri Fries + Any Shake', 179, 'Meal Offers', true, true),
    (v_cafe_id, 'Meal 2 - Pasta Meal Combo', 'Any Pasta + Garlic Bread + Cold Drink (Rs 20 add-on)', 149, 'Meal Offers', true, true),
    (v_cafe_id, 'Combo 1 - Chaap Combo', '1 Full Chaap + 2 Rumali Roti + 1 Cold Coffee', 199, 'Combos', true, true),
    (v_cafe_id, 'Combo 2 - Chaap Party Pack', '2 Full Chaap + 4 Rumali Roti + 4 Cold Coffee', 499, 'Combos', true, true),
    (v_cafe_id, 'Combo 3 - Quick Bite', '1 Paneer Roll + 1 Plain Maggi + 1 Cold Coffee', 149, 'Combos', true, true);

    -- =====================================================
    -- FINAL COUNT & VERIFICATION
    -- =====================================================
    SELECT COUNT(*) INTO v_count FROM public.menu_items WHERE cafe_id = v_cafe_id;
    RAISE NOTICE '✅ Total menu items inserted: %', v_count;

    -- Show category breakdown
    RAISE NOTICE '--- Category Breakdown ---';
    FOR rec IN
        SELECT category, COUNT(*) as cnt
        FROM public.menu_items
        WHERE cafe_id = v_cafe_id
        GROUP BY category
        ORDER BY category
    LOOP
        RAISE NOTICE '  %: % items', rec.category, rec.cnt;
    END LOOP;

END $$;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Verify the cafe was created
SELECT
    id,
    name,
    slug,
    type,
    location,
    phone,
    hours,
    location_scope,
    priority,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    is_active
FROM public.cafes
WHERE slug = 'shakestories';

-- Count menu items by category
SELECT
    category,
    COUNT(*) as item_count,
    MIN(price) as min_price,
    MAX(price) as max_price
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'shakestories')
GROUP BY category
ORDER BY category;

-- Show all menu items
SELECT
    name,
    price,
    category,
    is_vegetarian
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'shakestories')
ORDER BY category, price, name;

