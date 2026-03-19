-- =====================================================
-- ADD PIZZA PICASSO CAFE
-- =====================================================
-- This script adds Pizza Picasso as an off-campus cafe
-- and adds all menu items based on the provided menu
-- =====================================================

DO $$
DECLARE
    pizza_picasso_cafe_id UUID;
BEGIN
    -- Check if Pizza Picasso Cafe exists, if not create it
    SELECT id INTO pizza_picasso_cafe_id FROM public.cafes WHERE LOWER(name) LIKE '%pizza%picasso%' OR slug = 'pizzapicasso';
    
    -- If cafe doesn't exist, create it
    IF pizza_picasso_cafe_id IS NULL THEN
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
            'Pizza Picasso',
            'pizzapicasso',
            'Cafe',
            'Fast Food Premium Quality - Pizzas, Burgers, Momos, Wraps, Pasta, Sandwiches, and more!',
            'Manipal University Road, Jaipur, Rajasthan',
            '9929447755', -- From menu: M. 9929447755, 7357473457
            '11:00 AM - 11:00 PM', -- Update with actual hours if needed
            NULL, -- Update with actual image URL when available
            true,
            true,
            false, -- Off-campus cafe, typically delivery only
            20,
            'off_campus',
            true,
            NOW(),
            NOW()
        );
        
        -- Get the newly created cafe ID
        SELECT id INTO pizza_picasso_cafe_id FROM public.cafes WHERE slug = 'pizzapicasso';
    ELSE
        -- Update existing cafe
        UPDATE public.cafes
        SET
            name = 'Pizza Picasso',
            slug = 'pizzapicasso',
            type = 'Cafe',
            description = 'Fast Food Premium Quality - Pizzas, Burgers, Momos, Wraps, Pasta, Sandwiches, and more!',
            location = 'Manipal University Road, Jaipur, Rajasthan',
            phone = '9929447755',
            hours = '11:00 AM - 11:00 PM',
            accepting_orders = true,
            accept_delivery_orders = true,
            accept_table_orders = false,
            priority = 20,
            location_scope = 'off_campus',
            is_active = true,
            updated_at = NOW()
        WHERE id = pizza_picasso_cafe_id;
    END IF;
    
    -- Clear existing menu items for Pizza Picasso Cafe
    DELETE FROM public.menu_items WHERE cafe_id = pizza_picasso_cafe_id;
    
    RAISE NOTICE 'Pizza Picasso Cafe ID: %', pizza_picasso_cafe_id;
    
    -- ========================================
    -- PIZZA - VEGETARIAN (Small/Medium/Large)
    -- ========================================
    -- Note: Creating separate items for each size as they have different prices
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- Margarita Pizza
    (pizza_picasso_cafe_id, 'Margarita Pizza (Small)', 'Simple Cheese - Small', 130, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Margarita Pizza (Medium)', 'Simple Cheese - Medium', 240, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Margarita Pizza (Large)', 'Simple Cheese - Large', 450, 'Pizza - Vegetarian', true, true),
    
    -- Duble Cheese Pizza
    (pizza_picasso_cafe_id, 'Duble Cheese Pizza (Small)', 'Extra Cheese on Cheese - Small', 160, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Duble Cheese Pizza (Medium)', 'Extra Cheese on Cheese - Medium', 270, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Duble Cheese Pizza (Large)', 'Extra Cheese on Cheese - Large', 490, 'Pizza - Vegetarian', true, true),
    
    -- Sweet Corn Pizza
    (pizza_picasso_cafe_id, 'Sweet Corn Pizza (Small)', 'Corn, Cheese - Small', 160, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Sweet Corn Pizza (Medium)', 'Corn, Cheese - Medium', 290, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Sweet Corn Pizza (Large)', 'Corn, Cheese - Large', 500, 'Pizza - Vegetarian', true, true),
    
    -- Veggie Feast
    (pizza_picasso_cafe_id, 'Veggie Feast (Small)', 'Onion Capsicum & Sweet Corn - Small', 170, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggie Feast (Medium)', 'Onion Capsicum & Sweet Corn - Medium', 300, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggie Feast (Large)', 'Onion Capsicum & Sweet Corn - Large', 520, 'Pizza - Vegetarian', true, true),
    
    -- Veggie lover Pizza
    (pizza_picasso_cafe_id, 'Veggie lover Pizza (Small)', 'Onion, Tomato, Capsicum, Mushroom, Jalapeno - Small', 180, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggie lover Pizza (Medium)', 'Onion, Tomato, Capsicum, Mushroom, Jalapeno - Medium', 310, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggie lover Pizza (Large)', 'Onion, Tomato, Capsicum, Mushroom, Jalapeno - Large', 530, 'Pizza - Vegetarian', true, true),
    
    -- Hi Fi Pizza
    (pizza_picasso_cafe_id, 'Hi Fi Pizza (Small)', 'Onion, Capsicum, Red Paprika, Mushroom, Jalapeno - Small', 180, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Hi Fi Pizza (Medium)', 'Onion, Capsicum, Red Paprika, Mushroom, Jalapeno - Medium', 310, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Hi Fi Pizza (Large)', 'Onion, Capsicum, Red Paprika, Mushroom, Jalapeno - Large', 530, 'Pizza - Vegetarian', true, true),
    
    -- Exotica
    (pizza_picasso_cafe_id, 'Exotica (Small)', 'Red Paprika, Baby Corn, Green Capsicum, Black Olives, Jalapeno - Small', 190, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Exotica (Medium)', 'Red Paprika, Baby Corn, Green Capsicum, Black Olives, Jalapeno - Medium', 330, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Exotica (Large)', 'Red Paprika, Baby Corn, Green Capsicum, Black Olives, Jalapeno - Large', 540, 'Pizza - Vegetarian', true, true),
    
    -- Paneer Pizza
    (pizza_picasso_cafe_id, 'Paneer Pizza (Small)', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Small', 200, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Paneer Pizza (Medium)', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Medium', 330, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Paneer Pizza (Large)', 'Onion, Capsicum, Paneer, Tomato, Red Paprika - Large', 540, 'Pizza - Vegetarian', true, true),
    
    -- Tandoor Paneer Pizza
    (pizza_picasso_cafe_id, 'Tandoor Paneer Pizza (Small)', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato, Red Paprika - Small', 210, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Tandoor Paneer Pizza (Medium)', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato, Red Paprika - Medium', 350, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Tandoor Paneer Pizza (Large)', 'Tandoori Spicy Paneer, Onion, Capsicum, Tomato, Red Paprika - Large', 570, 'Pizza - Vegetarian', true, true),
    
    -- Cheese Makhni Pizza
    (pizza_picasso_cafe_id, 'Cheese Makhni Pizza (Small)', 'Makhni Sauce Paneer, Onion, Capsicum, Tomato, Red Paprika - Small', 220, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Cheese Makhni Pizza (Medium)', 'Makhni Sauce Paneer, Onion, Capsicum, Tomato, Red Paprika - Medium', 360, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Cheese Makhni Pizza (Large)', 'Makhni Sauce Paneer, Onion, Capsicum, Tomato, Red Paprika - Large', 580, 'Pizza - Vegetarian', true, true),
    
    -- Veggi Blast
    (pizza_picasso_cafe_id, 'Veggi Blast (Small)', 'Red Capsicum, Yellow Capsicum, Black Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Small', 230, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggi Blast (Medium)', 'Red Capsicum, Yellow Capsicum, Black Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Medium', 370, 'Pizza - Vegetarian', true, true),
    (pizza_picasso_cafe_id, 'Veggi Blast (Large)', 'Red Capsicum, Yellow Capsicum, Black Olives, Paneer, Mushroom, Onion, Tomatoes, Sweet Corn, Red Paprika - Large', 590, 'Pizza - Vegetarian', true, true);
    
    -- ========================================
    -- PIZZA - NON-VEGETARIAN (Small/Medium/Large)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- Chicken Peproni Pizza
    (pizza_picasso_cafe_id, 'Chicken Peproni Pizza (Small)', 'Mutton Peproni & Cheese - Small', 240, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Chicken Peproni Pizza (Medium)', 'Mutton Peproni & Cheese - Medium', 390, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Chicken Peproni Pizza (Large)', 'Mutton Peproni & Cheese - Large', 620, 'Pizza - Non-Vegetarian', false, true),
    
    -- Chicken Loaded Pizza
    (pizza_picasso_cafe_id, 'Chicken Loaded Pizza (Small)', 'Meatball, Chicken Salami, Onion, Red Paprika - Small', 270, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Chicken Loaded Pizza (Medium)', 'Meatball, Chicken Salami, Onion, Red Paprika - Medium', 460, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Chicken Loaded Pizza (Large)', 'Meatball, Chicken Salami, Onion, Red Paprika - Large', 700, 'Pizza - Non-Vegetarian', false, true),
    
    -- Triple Chicken Feast Pizza
    (pizza_picasso_cafe_id, 'Triple Chicken Feast Pizza (Small)', 'Meatball, Chicken Salami, Peproni, Onion, Tomato, Mushroom, Red Paprika - Small', 280, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Triple Chicken Feast Pizza (Medium)', 'Meatball, Chicken Salami, Peproni, Onion, Tomato, Mushroom, Red Paprika - Medium', 500, 'Pizza - Non-Vegetarian', false, true),
    (pizza_picasso_cafe_id, 'Triple Chicken Feast Pizza (Large)', 'Meatball, Chicken Salami, Peproni, Onion, Tomato, Mushroom, Red Paprika - Large', 740, 'Pizza - Non-Vegetarian', false, true);
    
    -- ========================================
    -- PIZZA EXTRAS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    -- Extra Topping
    (pizza_picasso_cafe_id, 'Extra Topping (Small)', 'Extra Topping - Small', 20, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Extra Topping (Medium)', 'Extra Topping - Medium', 40, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Extra Topping (Large)', 'Extra Topping - Large', 60, 'Pizza Extras', true, true),
    
    -- Extra Cheese
    (pizza_picasso_cafe_id, 'Extra Cheese (Small)', 'Extra Cheese - Small', 40, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Extra Cheese (Medium)', 'Extra Cheese - Medium', 70, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Extra Cheese (Large)', 'Extra Cheese - Large', 100, 'Pizza Extras', true, true),
    
    -- Cheese Burst
    (pizza_picasso_cafe_id, 'Cheese Burst (Small)', 'Cheese Burst - Small', 60, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Cheese Burst (Medium)', 'Cheese Burst - Medium', 120, 'Pizza Extras', true, true),
    (pizza_picasso_cafe_id, 'Cheese Burst (Large)', 'Cheese Burst - Large', 230, 'Pizza Extras', true, true);
    
    -- ========================================
    -- VEG BURGER
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Aloo Tikki Burger', 'Aloo Tikki Burger (Extra Cheese Slice +10)', 55, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Veg Supreme Burger', 'Veg Supreme Burger (Extra Cheese Slice +10)', 70, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Green Burger', 'Green Burger (Extra Cheese Slice +10)', 80, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Veg Masala Burger', 'Veg Masala Burger (Extra Cheese Slice +10)', 80, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Spinach Burger', 'Spinach Burger (Extra Cheese Slice +10)', 80, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Paneer Burger', 'Paneer Burger (Extra Cheese Slice +10)', 100, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Spicy Paneer Burger', 'Spicy Paneer Burger (Extra Cheese Slice +10)', 110, 'Veg Burger', true, true),
    (pizza_picasso_cafe_id, 'Double Vegetable Burger', 'Double Vegetable Burger (Extra Cheese Slice +10)', 150, 'Veg Burger', true, true);
    
    -- ========================================
    -- MOMOS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Veg Momos', 'Veg Momos (6 Pcs)', 70, 'Momos', true, true),
    (pizza_picasso_cafe_id, 'Paneer Momos', 'Paneer Momos (6 Pcs)', 100, 'Momos', true, true),
    (pizza_picasso_cafe_id, 'Chicken Momos', 'Chicken Momos (6 Pcs)', 120, 'Momos', false, true);
    
    -- ========================================
    -- WRAPS
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Aloo Wrap', 'Basic Aloo Patty', 60, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Special Wrap', 'Veg Patty', 70, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Veg Masala Wrap', 'Desi Masala Patty', 80, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Paneer Wrap', 'Paneer Patty', 110, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Spicy Paneer Wrap', 'Spicy Paneer Wrap', 120, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Pickle Tickle Wrap', 'Pickle Tickle Wrap', 80, 'Wraps', true, true),
    (pizza_picasso_cafe_id, 'Spicy Chicken Wrap', 'Spicy Chicken Wrap', 100, 'Wraps', false, true);
    
    -- ========================================
    -- FRENCH FRIES
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'French Fries', 'French Fries', 90, 'French Fries', true, true),
    (pizza_picasso_cafe_id, 'Peri-Peri Fries', 'Peri-Peri Fries', 110, 'French Fries', true, true),
    (pizza_picasso_cafe_id, 'Masala Fries', 'Masala Fries', 120, 'French Fries', true, true),
    (pizza_picasso_cafe_id, 'Cheese Fries', 'Cheese Fries', 130, 'French Fries', true, true),
    (pizza_picasso_cafe_id, 'Chicken Fingers', 'Chicken Fingers', 140, 'French Fries', false, true),
    (pizza_picasso_cafe_id, 'Chicken Fries', 'Chicken Fries', 160, 'French Fries', false, true),
    (pizza_picasso_cafe_id, 'Chicken Nuggets', 'Chicken Nuggets', 160, 'French Fries', false, true);
    
    -- ========================================
    -- CHICKEN BURGER
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Pickle Tickie Burger', 'Pickle Tickie Burger', 80, 'Chicken Burger', false, true),
    (pizza_picasso_cafe_id, 'Spicy Chicken Burger', 'Spicy Chicken Burger', 100, 'Chicken Burger', false, true),
    (pizza_picasso_cafe_id, 'Grill Chicken Burger', 'Grill Chicken Burger', 130, 'Chicken Burger', false, true),
    (pizza_picasso_cafe_id, 'Chicken with View Burger', 'Chicken with View Burger', 180, 'Chicken Burger', false, true);
    
    -- ========================================
    -- TWISTER
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Masala Twister', 'Masala Twister', 40, 'Twister', true, true),
    (pizza_picasso_cafe_id, 'Peri-peri Twister', 'Peri-peri Twister', 50, 'Twister', true, true),
    (pizza_picasso_cafe_id, 'Special Twister', 'Special Twister', 60, 'Twister', true, true);
    
    -- ========================================
    -- PASTA
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'White Sauce Pasta', 'White Sauce Pasta', 140, 'Pasta', true, true),
    (pizza_picasso_cafe_id, 'Red Sauce Pasta', 'Red Sauce Pasta', 160, 'Pasta', true, true),
    (pizza_picasso_cafe_id, 'Mix Sauce Pasta', 'Mix Sauce Pasta', 180, 'Pasta', true, true);
    
    -- ========================================
    -- SANDWICH
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Veg Grill Sandwich', 'Veg Grill Sandwich', 70, 'Sandwich', true, true),
    (pizza_picasso_cafe_id, 'Cheese Grill Sandwich', 'Cheese Grill Sandwich', 80, 'Sandwich', true, true),
    (pizza_picasso_cafe_id, 'Paneer Sandwich', 'Paneer Sandwich', 100, 'Sandwich', true, true);
    
    -- ========================================
    -- GARLIC BREAD
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Cheese Garlic Bread', 'Cheese Garlic Bread', 70, 'Garlic Bread', true, true),
    (pizza_picasso_cafe_id, 'Vegetable Garlic Bread', 'Vegetable Garlic Bread', 80, 'Garlic Bread', true, true),
    (pizza_picasso_cafe_id, 'Paneer Garlic Bread', 'Paneer Garlic Bread', 100, 'Garlic Bread', true, true);
    
    -- ========================================
    -- LAVA CAKE
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Chocolate Lava Cake', 'Chocolate Lava Cake', 100, 'Desserts', true, true);
    
    -- ========================================
    -- MOCKTAIL
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Ice Tea', 'Ice Tea', 80, 'Mocktail', true, true),
    (pizza_picasso_cafe_id, 'Blue Curacao Mojito', 'Blue Curacao Mojito', 90, 'Mocktail', true, true),
    (pizza_picasso_cafe_id, 'Green Apple Mojito', 'Green Apple Mojito', 90, 'Mocktail', true, true),
    (pizza_picasso_cafe_id, 'Cranberry Mojito', 'Cranberry Mojito', 90, 'Mocktail', true, true),
    (pizza_picasso_cafe_id, 'Bubblegum Mojito', 'Bubblegum Mojito', 100, 'Mocktail', true, true);
    
    -- ========================================
    -- MILK SHAKES (Large)
    -- ========================================
    INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_vegetarian, is_available) VALUES
    (pizza_picasso_cafe_id, 'Cold Coffee', 'Cold Coffee (Large)', 70, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Strawberry Shake', 'Strawberry Shake (Large)', 70, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Oreo Shake', 'Oreo Shake (Large)', 80, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Kit-Kat Shake', 'Kit-Kat Shake (Large)', 80, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Banana Shake', 'Banana Shake (Large)', 80, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Vanilla Shake', 'Vanilla Shake (Large)', 80, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Chocolate Shake', 'Chocolate Shake (Large)', 90, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Brown Shake', 'Brown Shake (Large)', 110, 'Milk Shakes', true, true),
    (pizza_picasso_cafe_id, 'Nutella Shake', 'Nutella Shake (Large)', 110, 'Milk Shakes', true, true);
    
    RAISE NOTICE 'Pizza Picasso Cafe successfully added/updated with % menu items', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = pizza_picasso_cafe_id);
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
WHERE slug = 'pizzapicasso';

-- Count menu items by category
SELECT 
    category,
    COUNT(*) as item_count
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'pizzapicasso')
GROUP BY category
ORDER BY category;

-- Show sample menu items
SELECT 
    name,
    price,
    category,
    is_vegetarian
FROM public.menu_items 
WHERE cafe_id = (SELECT id FROM public.cafes WHERE slug = 'pizzapicasso')
ORDER BY category, name
LIMIT 20;

