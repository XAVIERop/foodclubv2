-- Update Amor Cafe Menu - Remove all existing items and add new menu
-- This script deletes all current menu items for Amor and inserts the complete new menu

DO $$
DECLARE
    v_cafe_id UUID;
    deleted_count INTEGER;
BEGIN
    -- Find Amor cafe by name (case-insensitive)
    SELECT id INTO v_cafe_id 
    FROM public.cafes 
    WHERE LOWER(name) LIKE '%amor%' 
    LIMIT 1;
    
    -- Check if cafe exists
    IF v_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Amor cafe not found in database. Please check the cafe name.';
    END IF;
    
    -- Delete all existing menu items for Amor
    DELETE FROM public.menu_items 
    WHERE cafe_id = v_cafe_id;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % existing menu items for Amor', deleted_count;
    
    -- ========================================
    -- MAIN MENU ITEMS
    -- ========================================
    
    -- PIZZA
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Marghrita', 199, 'Pizza', true, true),
    (v_cafe_id, 'Veg Feast', 239, 'Pizza', true, true),
    (v_cafe_id, 'Onion Capsicum', 249, 'Pizza', true, true),
    (v_cafe_id, 'Cheese Corn', 269, 'Pizza', true, true),
    (v_cafe_id, 'Pesto Paneer', 269, 'Pizza', true, true),
    (v_cafe_id, 'Tandoori Paneer', 279, 'Pizza', true, true),
    (v_cafe_id, 'Pickled Jelepino', 279, 'Pizza', true, true);
    
    -- SANDWICH
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Bombay Sandwich', 89, 'Sandwich', true, true),
    (v_cafe_id, 'Simple Cheese', 89, 'Sandwich', true, true),
    (v_cafe_id, 'Veg Grilled', 99, 'Sandwich', true, true),
    (v_cafe_id, 'Tandoori Paneer', 129, 'Sandwich', true, true),
    (v_cafe_id, 'Masala Cheese Corn', 129, 'Sandwich', true, true),
    (v_cafe_id, 'Cheese Burst', 139, 'Sandwich', true, true),
    (v_cafe_id, 'Club Cheese', 159, 'Sandwich', true, true);
    
    -- BURGER
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Couch Potato Burger', 69, 'Burger', true, true),
    (v_cafe_id, 'Veg. Cheese Burger', 89, 'Burger', true, true),
    (v_cafe_id, 'Veg. Makhni Burger', 99, 'Burger', true, true),
    (v_cafe_id, 'Punjabi Gabru Burger', 109, 'Burger', true, true),
    (v_cafe_id, 'Paneer Masala Burger', 129, 'Burger', true, true);
    
    -- PASTA
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Arrabiata', 189, 'Pasta', true, true),
    (v_cafe_id, 'Alfredo', 229, 'Pasta', true, true),
    (v_cafe_id, 'Aglio e olio', 229, 'Pasta', true, true),
    (v_cafe_id, 'Pesto', 249, 'Pasta', true, true),
    (v_cafe_id, 'Salsa rosa', 249, 'Pasta', true, true);
    
    -- MAGGI
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Plain Maggi', 69, 'Maggi', true, true),
    (v_cafe_id, 'Veg Maggi', 79, 'Maggi', true, true),
    (v_cafe_id, 'Tandoori Maggi', 99, 'Maggi', true, true),
    (v_cafe_id, 'Cheese Maggi', 99, 'Maggi', true, true),
    (v_cafe_id, 'Cheese Chilli Maggi', 129, 'Maggi', true, true);
    
    -- NOODLES
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Noodles', 99, 'Noodles', true, true),
    (v_cafe_id, 'Hakka Noodles', 149, 'Noodles', true, true),
    (v_cafe_id, 'Schezwan Noodles', 149, 'Noodles', true, true),
    (v_cafe_id, 'Chilli Garlic Noodles', 149, 'Noodles', true, true),
    (v_cafe_id, 'Chilli Paneer Noodles', 159, 'Noodles', true, true);
    
    -- MOMOS
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Steam Momos', 79, 'Momos', true, true),
    (v_cafe_id, 'Fried Momos', 99, 'Momos', true, true),
    (v_cafe_id, 'Paneer Steam Momos', 99, 'Momos', true, true),
    (v_cafe_id, 'Paneer Fry Momos', 109, 'Momos', true, true);
    
    -- RICE
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Veg Fried Rice', 89, 'Rice', true, true),
    (v_cafe_id, 'Paneer Fried Rice', 119, 'Rice', true, true),
    (v_cafe_id, 'Manchurian Fried Rice', 119, 'Rice', true, true);
    
    -- MUNCHIES
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Salted Fries', 89, 'Munchies', true, true),
    (v_cafe_id, 'Peri Peri Fries', 99, 'Munchies', true, true),
    (v_cafe_id, 'Garlic Bread', 99, 'Munchies', true, true),
    (v_cafe_id, 'Cheese Chilli Toast', 99, 'Munchies', true, true),
    (v_cafe_id, 'Veg Spring Roll', 99, 'Munchies', true, true),
    (v_cafe_id, 'Wai Wai Bhel', 99, 'Munchies', true, true),
    (v_cafe_id, 'Cheese Nachos', 99, 'Munchies', true, true),
    (v_cafe_id, 'Cheese Fries', 129, 'Munchies', true, true),
    (v_cafe_id, 'Chilli Potato', 129, 'Munchies', true, true),
    (v_cafe_id, 'Cheese Cigar Roll', 139, 'Munchies', true, true),
    (v_cafe_id, 'Manchurian (Dry)', 139, 'Munchies', true, true),
    (v_cafe_id, 'Manchurian (Gravy)', 149, 'Munchies', true, true),
    (v_cafe_id, 'Loaded Nachos', 149, 'Munchies', true, true),
    (v_cafe_id, 'Jalapeno Cigar Roll', 149, 'Munchies', true, true),
    (v_cafe_id, 'Honey Chilli Potato', 149, 'Munchies', true, true),
    (v_cafe_id, 'Chilli Paneer (Dry)', 179, 'Munchies', true, true),
    (v_cafe_id, 'Chilli Paneer (Gravy)', 189, 'Munchies', true, true);
    
    -- SPECIAL WRAPS
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Cheese Corn Wrap', 119, 'Special Wraps', true, true),
    (v_cafe_id, 'Paneer Makhani Wrap', 129, 'Special Wraps', true, true),
    (v_cafe_id, 'Tangy Paneer Wrap', 129, 'Special Wraps', true, true),
    (v_cafe_id, 'Paneer Bhurji Wrap', 139, 'Special Wraps', true, true),
    (v_cafe_id, 'Pesto Wrap', 149, 'Special Wraps', true, true);
    
    -- ========================================
    -- DRINKS MENU ITEMS
    -- ========================================
    
    -- HOT CHOCO
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Hot Chocolate', 119, 'Hot Choco', true, true),
    (v_cafe_id, 'Hot Nutella', 149, 'Hot Choco', true, true),
    (v_cafe_id, 'Hot Ferroro', 159, 'Hot Choco', true, true);
    
    -- HOT TEA
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Green Tea', 49, 'Hot Tea', true, true),
    (v_cafe_id, 'Lemon Tea', 49, 'Hot Tea', true, true),
    (v_cafe_id, 'Detox Tea', 49, 'Hot Tea', true, true);
    
    -- BUBBLE ICE TEA
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Strawberry Bubble', 79, 'Bubble Ice Tea', true, true),
    (v_cafe_id, 'Blueberry Bubble', 79, 'Bubble Ice Tea', true, true),
    (v_cafe_id, 'Passion Bubble', 79, 'Bubble Ice Tea', true, true),
    (v_cafe_id, 'Mango Bubble', 79, 'Bubble Ice Tea', true, true),
    (v_cafe_id, 'Orange Bubble', 79, 'Bubble Ice Tea', true, true);
    
    -- ICE TEA
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Lemon Ice Tea', 99, 'Ice Tea', true, true),
    (v_cafe_id, 'Strawberry Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Watermelon Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Peach Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Cranberry Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Orange Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Green Apple Ice Tea', 109, 'Ice Tea', true, true),
    (v_cafe_id, 'Red Bull Ice Tea', 159, 'Ice Tea', true, true);
    
    -- ICED COFFEE
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Iced Espresso', 99, 'Iced Coffee', true, true),
    (v_cafe_id, 'Iced Americano', 99, 'Iced Coffee', true, true),
    (v_cafe_id, 'Iced Latte', 119, 'Iced Coffee', true, true),
    (v_cafe_id, 'Iced Caramel', 119, 'Iced Coffee', true, true),
    (v_cafe_id, 'Iced Mocha', 129, 'Iced Coffee', true, true);
    
    -- COFFEE WITH MILK
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Reguler Coffee', 69, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Cortado', 99, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Cappuccino/latte', 99, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Caramel cappuccino/latte', 119, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Hazelnut cappuccino/latte', 119, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Irish cappuccino/latte', 119, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Tiramisu cappuccino/latte', 119, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Vanilla cappuccino/latte', 119, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Nutella cappuccino/latte', 139, 'Coffee With Milk', true, true),
    (v_cafe_id, 'Mocha', 139, 'Coffee With Milk', true, true);
    
    -- COLD COFFEE
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Classic Frappe', 99, 'Cold Coffee', true, true),
    (v_cafe_id, 'Hazelnut Frappe', 109, 'Cold Coffee', true, true),
    (v_cafe_id, 'Irish Frappe', 109, 'Cold Coffee', true, true),
    (v_cafe_id, 'Tiramisu Frappe', 109, 'Cold Coffee', true, true),
    (v_cafe_id, 'Chocochip Frappe', 109, 'Cold Coffee', true, true),
    (v_cafe_id, 'Strawberry Frappe', 109, 'Cold Coffee', true, true),
    (v_cafe_id, 'Nutella Frappe', 129, 'Cold Coffee', true, true),
    (v_cafe_id, 'Brownie Frappe', 139, 'Cold Coffee', true, true);
    
    -- SHAKES
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Chocolate Shake', 99, 'Shakes', true, true),
    (v_cafe_id, 'Strawberry Shake', 109, 'Shakes', true, true),
    (v_cafe_id, 'Kit Kat Shake', 119, 'Shakes', true, true),
    (v_cafe_id, 'Oreo Shake', 119, 'Shakes', true, true),
    (v_cafe_id, 'Nutella Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Brownie Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Vanilla Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Blue Berry Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Butterscotch Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Blackcurrent Shake', 129, 'Shakes', true, true),
    (v_cafe_id, 'Biscoff Shake', 139, 'Shakes', true, true),
    (v_cafe_id, 'Ferroro Rocher Shake', 169, 'Shakes', true, true);
    
    -- BLACK COFFEE
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Espresso Shot', 59, 'Black Coffee', true, true),
    (v_cafe_id, 'Doppio (Double Shot)', 69, 'Black Coffee', true, true),
    (v_cafe_id, 'Americano', 99, 'Black Coffee', true, true),
    (v_cafe_id, 'Macchiato', 99, 'Black Coffee', true, true),
    (v_cafe_id, 'Affogato', 119, 'Black Coffee', true, true),
    (v_cafe_id, 'Irish Americano', 119, 'Black Coffee', true, true);
    
    -- MOCKTAILS
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Classic Lemonade', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Virgin Mojito', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Green Apple Mojito', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Watermelon Mojito', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Blue Lagoon', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Orange Mojito', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Black Current Mojito', 99, 'Mocktails', true, true),
    (v_cafe_id, 'Red Bull Mojito', 159, 'Mocktails', true, true);
    
    -- FAST-FOOD COMBO
    INSERT INTO public.menu_items (cafe_id, name, price, category, is_available, is_vegetarian) VALUES
    (v_cafe_id, 'Maggi With Mocktail', 139, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Burger With Fries, Coke', 139, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Cold Coffee With Sandwich', 169, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Arrabiata Pasta With Coke & Garlic Bread', 239, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Margharita Pizza With Cold Drink', 199, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Hot Coffee With French Fries', 109, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Veg Burger + Hot Regular Coffee', 129, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Cappuccino/latte With Veg Maggi', 139, 'Fast-Food Combo', true, true),
    (v_cafe_id, 'Veg Grilled Sandwich + Hot Coffee', 149, 'Fast-Food Combo', true, true);
    
    RAISE NOTICE 'Successfully inserted all new menu items for Amor cafe';
    
END $$;

-- Verification query
SELECT 
    category,
    COUNT(*) as item_count,
    MIN(price) as min_price,
    MAX(price) as max_price
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%amor%' LIMIT 1)
GROUP BY category
ORDER BY category;

