-- =====================================================
-- ADD HEAVEN CAFE
-- =====================================================
-- This script adds Heaven Cafe as an off-campus cafe
-- and adds all menu items based on the provided menu
-- Phone: +91 76888 69990
-- =====================================================

DO $$
DECLARE
    heaven_cafe_id UUID;
BEGIN
    -- Check if Heaven Cafe exists, if not create it
    SELECT id INTO heaven_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%heaven%cafe%' OR slug = 'heavencafe';

    -- If cafe doesn't exist, create it
    IF heaven_cafe_id IS NULL THEN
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
            'Heaven Cafe',
            'heavencafe',
            'Cafe',
            'Pizza, Burgers, Momos, Wraps, Pasta, Sandwiches, Shakes, Maggie, Rice, Starters and more!',
            'Manipal University Road, Jaipur, Rajasthan',
            '7688869990',
            '10:00 AM - 11:00 PM',
            'https://ik.imagekit.io/foodclub/Cafe/Heaven%20Cafe/mushroom-pizza-with-tomato-sauce-served-round-bamboo-board.jpg',
            true,
            true,
            false,
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );

        SELECT id INTO heaven_cafe_id FROM public.cafes WHERE slug = 'heavencafe';
    ELSE
        UPDATE public.cafes
        SET
            name = 'Heaven Cafe',
            slug = 'heavencafe',
            type = 'Cafe',
            description = 'Pizza, Burgers, Momos, Wraps, Pasta, Sandwiches, Shakes, Maggie, Rice, Starters and more!',
            location = 'Manipal University Road, Jaipur, Rajasthan',
            phone = '7688869990',
            hours = '10:00 AM - 11:00 PM',
            image_url = 'https://ik.imagekit.io/foodclub/Cafe/Heaven%20Cafe/mushroom-pizza-with-tomato-sauce-served-round-bamboo-board.jpg',
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = heaven_cafe_id;
    END IF;

    -- Clear existing menu items for Heaven Cafe
    DELETE FROM public.menu_items WHERE cafe_id = heaven_cafe_id;

    RAISE NOTICE 'Heaven Cafe ID: %', heaven_cafe_id;

    -- ========================================
    -- BURGER (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Aloo Tikki Burger', 'Classic aloo tikki burger', 50, 'Burger', true, true),
    (heaven_cafe_id, 'Mexican Burger', 'Mexican style veg burger', 60, 'Burger', true, true),
    (heaven_cafe_id, 'Mexican Cheese Burger', 'Mexican veg burger with cheese', 70, 'Burger', true, true),
    (heaven_cafe_id, 'Spicy Veg Burger', 'Spicy vegetable burger', 70, 'Burger', true, true),
    (heaven_cafe_id, 'Paneer Burger', 'Paneer burger', 70, 'Burger', true, true),
    (heaven_cafe_id, 'Crispy Paneer Burger', 'Crispy paneer burger', 80, 'Burger', true, true),
    (heaven_cafe_id, 'Paneer Cheese Burger', 'Paneer burger with cheese', 90, 'Burger', true, true);

    -- ========================================
    -- CHICKEN BURGER (Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Chicken Burger', 'Classic chicken burger', 80, 'Chicken Burger', false, true),
    (heaven_cafe_id, 'Chicken Cheese Burger', 'Chicken burger with cheese', 90, 'Chicken Burger', false, true),
    (heaven_cafe_id, 'Double Chicken Burger', 'Double chicken patty burger', 110, 'Chicken Burger', false, true),
    (heaven_cafe_id, 'Chicken Supreme Burger', 'Loaded chicken supreme burger', 110, 'Chicken Burger', false, true);

    -- ========================================
    -- SANDWICH (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Grilled Sandwich', 'Classic grilled sandwich', 50, 'Sandwich', true, true),
    (heaven_cafe_id, 'Cheese Sandwich', 'Cheese sandwich', 70, 'Sandwich', true, true),
    (heaven_cafe_id, 'Paneer Sandwich', 'Paneer sandwich', 70, 'Sandwich', true, true),
    (heaven_cafe_id, 'Paneer Cheese Sandwich', 'Paneer sandwich with cheese', 80, 'Sandwich', true, true),
    (heaven_cafe_id, 'Tandoori Sandwich', 'Tandoori style sandwich', 80, 'Sandwich', true, true),
    (heaven_cafe_id, 'Cheese Corn Sandwich', 'Cheese and corn sandwich', 80, 'Sandwich', true, true);

    -- ========================================
    -- CHICKEN SANDWICH (Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Chicken Sandwich', 'Chicken sandwich', 80, 'Chicken Sandwich', false, true),
    (heaven_cafe_id, 'Chicken Cheese Sandwich', 'Chicken sandwich with cheese', 100, 'Chicken Sandwich', false, true);

    -- ========================================
    -- WRAPS (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Aloo Tikki Wrap', 'Aloo tikki wrap', 50, 'Wraps', true, true),
    (heaven_cafe_id, 'Mexican Wrap', 'Mexican style veg wrap', 60, 'Wraps', true, true),
    (heaven_cafe_id, 'Mexicancies Wrap', 'Mexicancies veg wrap', 70, 'Wraps', true, true),
    (heaven_cafe_id, 'Paneer Wrap', 'Paneer wrap', 70, 'Wraps', true, true),
    (heaven_cafe_id, 'Paneer Cheese Wrap', 'Paneer wrap with cheese', 80, 'Wraps', true, true),
    (heaven_cafe_id, 'Paneer Tikka Wrap', 'Paneer tikka wrap', 80, 'Wraps', true, true),
    (heaven_cafe_id, 'Paneer Challi Wrap', 'Paneer challi wrap', 80, 'Wraps', true, true);

    -- ========================================
    -- CHICKEN WRAPS (Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Chicken Wrap', 'Classic chicken wrap', 80, 'Chicken Wraps', false, true),
    (heaven_cafe_id, 'Chicken Tikka Wrap', 'Chicken tikka wrap', 90, 'Chicken Wraps', false, true),
    (heaven_cafe_id, 'Chakin Challi Wrap', 'Chicken challi wrap', 90, 'Chicken Wraps', false, true),
    (heaven_cafe_id, 'Piri Piri Chicken Wrap', 'Piri piri chicken wrap', 100, 'Chicken Wraps', false, true);

    -- ========================================
    -- MOMOS (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Veg Steam Momos', 'Steamed veg momos', 60, 'Momos', true, true),
    (heaven_cafe_id, 'Veg Fried Momos', 'Fried veg momos', 70, 'Momos', true, true),
    (heaven_cafe_id, 'Veg Peri-Peri Fried Momos', 'Peri-peri fried veg momos', 80, 'Momos', true, true),
    (heaven_cafe_id, 'Paneer Steam Momos', 'Steamed paneer momos', 80, 'Momos', true, true),
    (heaven_cafe_id, 'Paneer Fried Momos', 'Fried paneer momos', 90, 'Momos', true, true),
    (heaven_cafe_id, 'Gravy Momos', 'Momos in gravy', 90, 'Momos', true, true),
    (heaven_cafe_id, 'Kurkure Momos', 'Crispy kurkure momos', 90, 'Momos', true, true);

    -- ========================================
    -- CHICKEN MOMOS (Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Chicken Steam Momos', 'Steamed chicken momos', 90, 'Chicken Momos', false, true),
    (heaven_cafe_id, 'Chicken Fried Momos', 'Fried chicken momos', 100, 'Chicken Momos', false, true),
    (heaven_cafe_id, 'Chicken Peri Peri Momos', 'Peri peri chicken momos', 110, 'Chicken Momos', false, true),
    (heaven_cafe_id, 'Chicken Kurkure Momos', 'Crispy kurkure chicken momos', 130, 'Chicken Momos', false, true);

    -- ========================================
    -- PASTA (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'White Sauce Pasta', 'Classic white sauce pasta', 140, 'Pasta', true, true),
    (heaven_cafe_id, 'Red Sauce Pasta', 'Classic red sauce pasta', 150, 'Pasta', true, true),
    (heaven_cafe_id, 'Mix Sauce Pasta', 'Mix sauce pasta', 160, 'Pasta', true, true);

    -- ========================================
    -- FRIES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Classic Fries', 'Classic french fries', 70, 'Fries', true, true),
    (heaven_cafe_id, 'Peri-Peri Fries', 'Peri-peri seasoned fries', 80, 'Fries', true, true),
    (heaven_cafe_id, 'Cheesy Fries', 'Fries with cheese', 90, 'Fries', true, true),
    (heaven_cafe_id, 'Paneer Nuggets', 'Crispy paneer nuggets', 90, 'Fries', true, true);

    -- ========================================
    -- PATTIES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Masala Patties', 'Masala patties', 35, 'Patties', true, true),
    (heaven_cafe_id, 'Masala Cheese Patties', 'Masala patties with cheese', 40, 'Patties', true, true),
    (heaven_cafe_id, 'Masala Paneer Patties', 'Masala patties with paneer', 45, 'Patties', true, true);

    -- ========================================
    -- STARTERS (Mixed Veg/Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Vada Pav', 'Classic vada pav', 40, 'Starters', true, true),
    (heaven_cafe_id, 'Paneer Nuggets (Starter)', 'Crispy paneer nuggets', 90, 'Starters', true, true),
    (heaven_cafe_id, 'Honey Chili Potato', 'Honey chili potato', 110, 'Starters', true, true),
    (heaven_cafe_id, 'Chili Paneer', 'Spicy chili paneer', 120, 'Starters', true, true),
    (heaven_cafe_id, 'Chicken Nuggets', 'Crispy chicken nuggets', 120, 'Starters', false, true),
    (heaven_cafe_id, 'Chicken Chili', 'Spicy chicken chili', 150, 'Starters', false, true),
    (heaven_cafe_id, 'Chicken Supreme (Starter)', 'Chicken supreme starter', 150, 'Starters', false, true);

    -- ========================================
    -- RICE (Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Jeera Rice', 'Jeera rice', 100, 'Rice', true, true),
    (heaven_cafe_id, 'Fried Rice', 'Veg fried rice', 120, 'Rice', true, true),
    (heaven_cafe_id, 'Schezwan Fried Rice', 'Schezwan veg fried rice', 130, 'Rice', true, true),
    (heaven_cafe_id, 'Paneer Fried Rice', 'Paneer fried rice', 140, 'Rice', true, true),
    (heaven_cafe_id, 'Shezwan Paneer Fried Rice', 'Schezwan paneer fried rice', 150, 'Rice', true, true),
    (heaven_cafe_id, 'Paneer Nuggets Rice', 'Rice with paneer nuggets', 150, 'Rice', true, true);

    -- ========================================
    -- CHICKEN RICE (Non-Veg)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Egg Rice', 'Egg fried rice', 130, 'Chicken Rice', false, true),
    (heaven_cafe_id, 'Chicken Fried Rice', 'Chicken fried rice', 150, 'Chicken Rice', false, true),
    (heaven_cafe_id, 'Chicken Nuggets Rice', 'Rice with chicken nuggets', 160, 'Chicken Rice', false, true),
    (heaven_cafe_id, 'Chicken Shezwaan Rice', 'Schezwan chicken rice', 170, 'Chicken Rice', false, true);

    -- ========================================
    -- MAGGIE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Plain Maggie', 'Plain maggi', 40, 'Maggie', true, true),
    (heaven_cafe_id, 'Veggie Maggie', 'Veggie maggi', 50, 'Maggie', true, true),
    (heaven_cafe_id, 'Veggie Cheese Maggie', 'Veggie cheese maggi', 60, 'Maggie', true, true),
    (heaven_cafe_id, 'Cheese Maggie', 'Cheese maggi', 70, 'Maggie', true, true),
    (heaven_cafe_id, 'Tadkaa Maggie', 'Tadka maggi', 70, 'Maggie', true, true),
    (heaven_cafe_id, 'Tandoori Maggie', 'Tandoori maggi', 70, 'Maggie', true, true),
    (heaven_cafe_id, 'Paneer Maggie', 'Paneer maggi', 70, 'Maggie', true, true),
    (heaven_cafe_id, 'Paneer Tadkaa Maggie', 'Paneer tadka maggi', 80, 'Maggie', true, true);

    -- ========================================
    -- COFFEE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Hot Coffee', 'Hot coffee', 20, 'Coffee', true, true),
    (heaven_cafe_id, 'Black Coffee', 'Black coffee', 20, 'Coffee', true, true),
    (heaven_cafe_id, 'Cold Coffee (Regular)', 'Cold coffee - regular', 70, 'Coffee', true, true),
    (heaven_cafe_id, 'Cold Coffee (Large)', 'Cold coffee - large', 120, 'Coffee', true, true);

    -- ========================================
    -- SHAKES (Regular / Large)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- Vanilla Shake 70/120
    (heaven_cafe_id, 'Vanilla Shake (Regular)', 'Vanilla shake - regular', 70, 'Shakes', true, true),
    (heaven_cafe_id, 'Vanilla Shake (Large)', 'Vanilla shake - large', 120, 'Shakes', true, true),
    -- Mango Shake 80/140
    (heaven_cafe_id, 'Mango Shake (Regular)', 'Mango shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Mango Shake (Large)', 'Mango shake - large', 140, 'Shakes', true, true),
    -- Strawberry Shake 80/140
    (heaven_cafe_id, 'Strawberry Shake (Regular)', 'Strawberry shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Strawberry Shake (Large)', 'Strawberry shake - large', 140, 'Shakes', true, true),
    -- Chocolate Shake 80/140
    (heaven_cafe_id, 'Chocolate Shake (Regular)', 'Chocolate shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Chocolate Shake (Large)', 'Chocolate shake - large', 140, 'Shakes', true, true),
    -- Butter-Scotch Shake 80/140
    (heaven_cafe_id, 'Butter-Scotch Shake (Regular)', 'Butter-scotch shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Butter-Scotch Shake (Large)', 'Butter-scotch shake - large', 140, 'Shakes', true, true),
    -- Kit-Kat Shake 80/140
    (heaven_cafe_id, 'Kit-Kat Shake (Regular)', 'Kit-Kat shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Kit-Kat Shake (Large)', 'Kit-Kat shake - large', 140, 'Shakes', true, true),
    -- Oreo Shake 80/140
    (heaven_cafe_id, 'Oreo Shake (Regular)', 'Oreo shake - regular', 80, 'Shakes', true, true),
    (heaven_cafe_id, 'Oreo Shake (Large)', 'Oreo shake - large', 140, 'Shakes', true, true),
    -- Nutella Shake 100/160
    (heaven_cafe_id, 'Nutella Shake (Regular)', 'Nutella shake - regular', 100, 'Shakes', true, true),
    (heaven_cafe_id, 'Nutella Shake (Large)', 'Nutella shake - large', 160, 'Shakes', true, true),
    -- Brownie Shake 100/160
    (heaven_cafe_id, 'Brownie Shake (Regular)', 'Brownie shake - regular', 100, 'Shakes', true, true),
    (heaven_cafe_id, 'Brownie Shake (Large)', 'Brownie shake - large', 160, 'Shakes', true, true),
    -- Black Currant Shake 100/160
    (heaven_cafe_id, 'Black Currant Shake (Regular)', 'Black currant shake - regular', 100, 'Shakes', true, true),
    (heaven_cafe_id, 'Black Currant Shake (Large)', 'Black currant shake - large', 160, 'Shakes', true, true);

    -- ========================================
    -- MOCKTAILS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Nimbu Paani', 'Fresh nimbu paani', 30, 'Mocktails', true, true),
    (heaven_cafe_id, 'Ice Tea', 'Refreshing ice tea', 40, 'Mocktails', true, true),
    (heaven_cafe_id, 'Lemon Soda', 'Fresh lemon soda', 40, 'Mocktails', true, true),
    (heaven_cafe_id, 'Water Melon', 'Watermelon mocktail', 50, 'Mocktails', true, true),
    (heaven_cafe_id, 'Green Apple', 'Green apple mocktail', 50, 'Mocktails', true, true),
    (heaven_cafe_id, 'Mint Mojito', 'Fresh mint mojito', 50, 'Mocktails', true, true),
    (heaven_cafe_id, 'Blue Lagoon', 'Blue lagoon mocktail', 60, 'Mocktails', true, true);

    -- ========================================
    -- GARLIC BREAD
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Veg Parcel', 'Veg parcel garlic bread', 70, 'Garlic Bread', true, true),
    (heaven_cafe_id, 'Cheese Garlic Bread', 'Cheese garlic bread', 90, 'Garlic Bread', true, true),
    (heaven_cafe_id, 'Stuffed Garlic Bread', 'Stuffed garlic bread', 100, 'Garlic Bread', true, true);

    -- ========================================
    -- DESSERTS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (heaven_cafe_id, 'Rum Ball', 'Chocolate rum ball', 60, 'Desserts', true, true),
    (heaven_cafe_id, 'Choco Lava', 'Chocolate lava cake', 70, 'Desserts', true, true),
    (heaven_cafe_id, 'Brownie with Ice Cream', 'Brownie served with ice cream', 120, 'Desserts', true, true);

    -- ========================================
    -- PIZZA - VEGETARIAN (Small / Medium / Large)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- French Onion 99/200/380
    (heaven_cafe_id, 'French Onion Pizza (Small)', 'Signature onion - Small', 99, 'Pizza', true, true),
    (heaven_cafe_id, 'French Onion Pizza (Medium)', 'Signature onion - Medium', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'French Onion Pizza (Large)', 'Signature onion - Large', 380, 'Pizza', true, true),
    -- Creamy Tomato Pizza 99/200/380
    (heaven_cafe_id, 'Creamy Tomato Pizza (Small)', 'Classic tomato - Small', 99, 'Pizza', true, true),
    (heaven_cafe_id, 'Creamy Tomato Pizza (Medium)', 'Classic tomato - Medium', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'Creamy Tomato Pizza (Large)', 'Classic tomato - Large', 380, 'Pizza', true, true),
    -- Capsicum Pizza 99/200/390
    (heaven_cafe_id, 'Capsicum Pizza (Small)', 'Tomato, capsicum, mushrooms - Small', 99, 'Pizza', true, true),
    (heaven_cafe_id, 'Capsicum Pizza (Medium)', 'Tomato, capsicum, mushrooms - Medium', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'Capsicum Pizza (Large)', 'Tomato, capsicum, mushrooms - Large', 390, 'Pizza', true, true),
    -- Cheese N Corn 120/220/390
    (heaven_cafe_id, 'Cheese N Corn Pizza (Small)', 'Classic cheese and corn - Small', 120, 'Pizza', true, true),
    (heaven_cafe_id, 'Cheese N Corn Pizza (Medium)', 'Classic cheese and corn - Medium', 220, 'Pizza', true, true),
    (heaven_cafe_id, 'Cheese N Corn Pizza (Large)', 'Classic cheese and corn - Large', 390, 'Pizza', true, true),
    -- Margherita 120/200/390
    (heaven_cafe_id, 'Margherita Pizza (Small)', 'Classic cheese - Small', 120, 'Pizza', true, true),
    (heaven_cafe_id, 'Margherita Pizza (Medium)', 'Classic cheese - Medium', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'Margherita Pizza (Large)', 'Classic cheese - Large', 390, 'Pizza', true, true),
    -- Dope Margherita 150/280/480
    (heaven_cafe_id, 'Dope Margherita Pizza (Small)', 'Extra cheese - Small', 150, 'Pizza', true, true),
    (heaven_cafe_id, 'Dope Margherita Pizza (Medium)', 'Extra cheese - Medium', 280, 'Pizza', true, true),
    (heaven_cafe_id, 'Dope Margherita Pizza (Large)', 'Extra cheese - Large', 480, 'Pizza', true, true),
    -- Veggie Paradise 140/240/390
    (heaven_cafe_id, 'Veggie Paradise Pizza (Small)', 'Onion, capsicum, tomato, sweet corn - Small', 140, 'Pizza', true, true),
    (heaven_cafe_id, 'Veggie Paradise Pizza (Medium)', 'Onion, capsicum, tomato, sweet corn - Medium', 240, 'Pizza', true, true),
    (heaven_cafe_id, 'Veggie Paradise Pizza (Large)', 'Onion, capsicum, tomato, sweet corn - Large', 390, 'Pizza', true, true),
    -- High-Five 200/320/450
    (heaven_cafe_id, 'High-Five Pizza (Small)', 'Onion, red capsicum, mushroom, tomato, red paprika - Small', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'High-Five Pizza (Medium)', 'Onion, red capsicum, mushroom, tomato, red paprika - Medium', 320, 'Pizza', true, true),
    (heaven_cafe_id, 'High-Five Pizza (Large)', 'Onion, red capsicum, mushroom, tomato, red paprika - Large', 450, 'Pizza', true, true),
    -- Deluxe Veggie 230/350/500
    (heaven_cafe_id, 'Deluxe Veggie Pizza (Small)', 'Red paprika, baby corn, green capsicum, jalapeno - Small', 230, 'Pizza', true, true),
    (heaven_cafe_id, 'Deluxe Veggie Pizza (Medium)', 'Red paprika, baby corn, green capsicum, jalapeno - Medium', 350, 'Pizza', true, true),
    (heaven_cafe_id, 'Deluxe Veggie Pizza (Large)', 'Red paprika, baby corn, green capsicum, jalapeno - Large', 500, 'Pizza', true, true),
    -- Veg Loaded 250/380/550
    (heaven_cafe_id, 'Veg Loaded Pizza (Small)', 'Black olives, capsicum, paneer, mushroom, golden corn, tomato, jalapeno, red pepper - Small', 250, 'Pizza', true, true),
    (heaven_cafe_id, 'Veg Loaded Pizza (Medium)', 'Black olives, capsicum, paneer, mushroom, golden corn, tomato, jalapeno, red pepper - Medium', 380, 'Pizza', true, true),
    (heaven_cafe_id, 'Veg Loaded Pizza (Large)', 'Black olives, capsicum, paneer, mushroom, golden corn, tomato, jalapeno, red pepper - Large', 550, 'Pizza', true, true),
    -- Peppy Paneer 180/320/480
    (heaven_cafe_id, 'Peppy Paneer Pizza (Small)', 'Onion, capsicum, paprika, paneer - Small', 180, 'Pizza', true, true),
    (heaven_cafe_id, 'Peppy Paneer Pizza (Medium)', 'Onion, capsicum, paprika, paneer - Medium', 320, 'Pizza', true, true),
    (heaven_cafe_id, 'Peppy Paneer Pizza (Large)', 'Onion, capsicum, paprika, paneer - Large', 480, 'Pizza', true, true),
    -- Tandoori Paneer 190/330/500
    (heaven_cafe_id, 'Tandoori Paneer Pizza (Small)', 'Onion, tomato, capsicum, paprika, tandoori sauce, paneer - Small', 190, 'Pizza', true, true),
    (heaven_cafe_id, 'Tandoori Paneer Pizza (Medium)', 'Onion, tomato, capsicum, paprika, tandoori sauce, paneer - Medium', 330, 'Pizza', true, true),
    (heaven_cafe_id, 'Tandoori Paneer Pizza (Large)', 'Onion, tomato, capsicum, paprika, tandoori sauce, paneer - Large', 500, 'Pizza', true, true),
    -- Paneer Tikka 200/350/550
    (heaven_cafe_id, 'Paneer Tikka Pizza (Small)', 'Tikka paneer, onion, capsicum, tomato, paprika - Small', 200, 'Pizza', true, true),
    (heaven_cafe_id, 'Paneer Tikka Pizza (Medium)', 'Tikka paneer, onion, capsicum, tomato, paprika - Medium', 350, 'Pizza', true, true),
    (heaven_cafe_id, 'Paneer Tikka Pizza (Large)', 'Tikka paneer, onion, capsicum, tomato, paprika - Large', 550, 'Pizza', true, true),
    -- Paneer Makhani 210/370/600
    (heaven_cafe_id, 'Paneer Makhani Pizza (Small)', 'Onion, paneer, capsicum, makhani sauce - Small', 210, 'Pizza', true, true),
    (heaven_cafe_id, 'Paneer Makhani Pizza (Medium)', 'Onion, paneer, capsicum, makhani sauce - Medium', 370, 'Pizza', true, true),
    (heaven_cafe_id, 'Paneer Makhani Pizza (Large)', 'Onion, paneer, capsicum, makhani sauce - Large', 600, 'Pizza', true, true),
    -- Achari Paneer 210/370/600
    (heaven_cafe_id, 'Achari Paneer Pizza (Small)', 'Onion, capsicum, tomato, sweet corn, achari sauce, paprika - Small', 210, 'Pizza', true, true),
    (heaven_cafe_id, 'Achari Paneer Pizza (Medium)', 'Onion, capsicum, tomato, sweet corn, achari sauce, paprika - Medium', 370, 'Pizza', true, true),
    (heaven_cafe_id, 'Achari Paneer Pizza (Large)', 'Onion, capsicum, tomato, sweet corn, achari sauce, paprika - Large', 600, 'Pizza', true, true);

    -- ========================================
    -- CHICKEN PIZZA (Non-Veg) (Small / Medium / Large)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- Chicken Tikka 200/350/550
    (heaven_cafe_id, 'Chicken Tikka Pizza (Small)', 'Chicken, onion, red paprika, capsicum - Small', 200, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Tikka Pizza (Medium)', 'Chicken, onion, red paprika, capsicum - Medium', 350, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Tikka Pizza (Large)', 'Chicken, onion, red paprika, capsicum - Large', 550, 'Chicken Pizza', false, true),
    -- Chicken Pepperon 210/370/600
    (heaven_cafe_id, 'Chicken Pepperon Pizza (Small)', 'Chicken pepperoni, red paprika - Small', 210, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Pepperon Pizza (Medium)', 'Chicken pepperoni, red paprika - Medium', 370, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Pepperon Pizza (Large)', 'Chicken pepperoni, red paprika - Large', 600, 'Chicken Pizza', false, true),
    -- Chicken Burst 250/450/600
    (heaven_cafe_id, 'Chicken Burst Pizza (Small)', 'Loaded with chicken tikka, meatball, cheese - Small', 250, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Burst Pizza (Medium)', 'Loaded with chicken tikka, meatball, cheese - Medium', 450, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Burst Pizza (Large)', 'Loaded with chicken tikka, meatball, cheese - Large', 600, 'Chicken Pizza', false, true),
    -- Chicken Supreme 250/450/600
    (heaven_cafe_id, 'Chicken Supreme Pizza (Small)', 'Onion, capsicum, red paprika, chicken tikka, BBQ chicken - Small', 250, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Supreme Pizza (Medium)', 'Onion, capsicum, red paprika, chicken tikka, BBQ chicken - Medium', 450, 'Chicken Pizza', false, true),
    (heaven_cafe_id, 'Chicken Supreme Pizza (Large)', 'Onion, capsicum, red paprika, chicken tikka, BBQ chicken - Large', 600, 'Chicken Pizza', false, true);

    -- ========================================
    -- VERIFICATION
    -- ========================================
    RAISE NOTICE 'Heaven Cafe successfully added/updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = heaven_cafe_id);
END $$;

-- Verify the cafe was created
SELECT
    id,
    name,
    slug,
    location_scope,
    priority,
    phone,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    is_active
FROM public.cafes
WHERE slug = 'heavencafe';

-- Count menu items by category
SELECT
    category,
    COUNT(*) as item_count
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'heavencafe')
GROUP BY category
ORDER BY category;

-- Total item count
SELECT
    COUNT(*) as total_items
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'heavencafe');

