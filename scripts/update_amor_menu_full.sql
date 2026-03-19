-- Update Amor Menu
-- This script removes all existing menu items and adds the new menu
-- based on the provided menu images.
-- Date Range context: Menu update requested for full replacement.

DO $$
DECLARE
    cafe_id_var UUID;
    deleted_count INTEGER;
BEGIN
    -- Find the cafe
    SELECT id INTO cafe_id_var
    FROM cafes
    WHERE slug = 'amor'
       OR LOWER(name) = 'amor'
       OR LOWER(name) LIKE '%amor%'
    LIMIT 1;

    IF cafe_id_var IS NULL THEN
        RAISE EXCEPTION 'Cafe "Amor" not found!';
    END IF;

    RAISE NOTICE 'Found cafe: % (ID: %)', (SELECT name FROM cafes WHERE id = cafe_id_var), cafe_id_var;

    -- Delete all existing menu items for this cafe
    DELETE FROM menu_items WHERE cafe_id = cafe_id_var;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % existing menu items', deleted_count;

    -- SANDWICH
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Bombay Sandwich', 'SANDWICH', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Simple Cheese', 'SANDWICH', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Grilled', 'SANDWICH', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tandoori Paneer', 'SANDWICH', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Masala Cheese Corn', 'SANDWICH', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Burst', 'SANDWICH', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Club Cheese', 'SANDWICH', 159, true, true, NOW(), NOW());

    -- BURGER
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Couch Potato Burger', 'BURGER', 69, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg. Cheese Burger', 'BURGER', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg. Makhni Burger', 'BURGER', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Punjabi Gabru Burger', 'BURGER', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Masala Burger', 'BURGER', 129, true, true, NOW(), NOW());

    -- PIZZA
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Margherita', 'PIZZA', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Feast', 'PIZZA', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Onion Capsicum', 'PIZZA', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Corn', 'PIZZA', 269, true, true, NOW(), NOW()),
    (cafe_id_var, 'Pesto Paneer', 'PIZZA', 269, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tandoori Paneer', 'PIZZA', 279, true, true, NOW(), NOW()),
    (cafe_id_var, 'Pickled Jalepino', 'PIZZA', 279, true, true, NOW(), NOW());

    -- PASTA
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Arrabiata', 'PASTA', 189, true, true, NOW(), NOW()),
    (cafe_id_var, 'Alfredo', 'PASTA', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Aglio e olio', 'PASTA', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Pesto', 'PASTA', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Salsa rosa', 'PASTA', 249, true, true, NOW(), NOW());

    -- MUNCHIES
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Salted Fries', 'MUNCHIES', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Peri Peri Fries', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Garlic Bread', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Chilli Toast', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Spring Roll', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Wai Wai Bhel', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Nachos', 'MUNCHIES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Fries', 'MUNCHIES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Potato', 'MUNCHIES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Cigar Roll', 'MUNCHIES', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Manchurian (Dry)', 'MUNCHIES', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Manchurian (Gravy)', 'MUNCHIES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Loaded Nachos', 'MUNCHIES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Jalapeno Cigar Roll', 'MUNCHIES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Honey Chilli Potato', 'MUNCHIES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Paneer (Dry)', 'MUNCHIES', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Paneer (Gravy)', 'MUNCHIES', 189, true, true, NOW(), NOW());

    -- NOODLES
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Noodles', 'NOODLES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hakka Noodles', 'NOODLES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Schezwan Noodles', 'NOODLES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Garlic Noodles', 'NOODLES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Paneer Noodles', 'NOODLES', 159, true, true, NOW(), NOW());

    -- MAGGI
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Plain Maggi', 'MAGGI', 69, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Maggi', 'MAGGI', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tandoori Maggi', 'MAGGI', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Maggi', 'MAGGI', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Chilli Maggi', 'MAGGI', 129, true, true, NOW(), NOW());

    -- RICE
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Fried Rice', 'RICE', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Fried Rice', 'RICE', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Manchurian Fried Rice', 'RICE', 119, true, true, NOW(), NOW());

    -- MOMOS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Steam Momos', 'MOMOS', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Fried Momos', 'MOMOS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Steam Momos', 'MOMOS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Fry Momos', 'MOMOS', 109, true, true, NOW(), NOW());

    -- SPECIAL WRAPS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Cheese Corn Wrap', 'SPECIAL WRAPS', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Makhani Wrap', 'SPECIAL WRAPS', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tangy Paneer Wrap', 'SPECIAL WRAPS', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Bhurji Wrap', 'SPECIAL WRAPS', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Pesto Wrap', 'SPECIAL WRAPS', 149, true, true, NOW(), NOW());

    -- HOT CHOCO
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Hot Chocolate', 'HOT CHOCO', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hot Nutella', 'HOT CHOCO', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hot Ferrero', 'HOT CHOCO', 159, true, true, NOW(), NOW());

    -- HOT TEA
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Green Tea', 'HOT TEA', 49, true, true, NOW(), NOW()),
    (cafe_id_var, 'Lemon Tea', 'HOT TEA', 49, true, true, NOW(), NOW()),
    (cafe_id_var, 'Detox Tea', 'HOT TEA', 49, true, true, NOW(), NOW());

    -- BUBBLE ICE TEA
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Strawberry Bubble', 'BUBBLE ICE TEA', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Blueberry Bubble', 'BUBBLE ICE TEA', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Passion Bubble', 'BUBBLE ICE TEA', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Mango Bubble', 'BUBBLE ICE TEA', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Orange Bubble', 'BUBBLE ICE TEA', 79, true, true, NOW(), NOW());

    -- ICE TEA
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Lemon Ice Tea', 'ICE TEA', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Strawberry Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Watermelon Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Peach Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cranberry Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Orange Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Green Apple Ice Tea', 'ICE TEA', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Red Bull Ice Tea', 'ICE TEA', 159, true, true, NOW(), NOW());

    -- ICED COFFEE
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Iced Espresso', 'ICED COFFEE', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Iced Americano', 'ICED COFFEE', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Iced Latte', 'ICED COFFEE', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Iced Caramel', 'ICED COFFEE', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Iced Mocha', 'ICED COFFEE', 129, true, true, NOW(), NOW());

    -- COFFEE WITH MILK
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Reguler Coffee', 'COFFEE WITH MILK', 69, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cortado', 'COFFEE WITH MILK', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cappuccino/latte', 'COFFEE WITH MILK', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Caramel cappuccino/latte', 'COFFEE WITH MILK', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hazelnut cappuccino/latte', 'COFFEE WITH MILK', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Irish cappuccino/latte', 'COFFEE WITH MILK', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tiramisu cappuccino/latte', 'COFFEE WITH MILK', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Vanilla cappuccino/latte', 'COFFEE WITH MILK', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Nutella cappuccino/latte', 'COFFEE WITH MILK', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Mocha', 'COFFEE WITH MILK', 139, true, true, NOW(), NOW());

    -- BLACK COFFEE
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Espresso Shot', 'BLACK COFFEE', 59, true, true, NOW(), NOW()),
    (cafe_id_var, 'Doppio (Double Shot)', 'BLACK COFFEE', 69, true, true, NOW(), NOW()),
    (cafe_id_var, 'Americano', 'BLACK COFFEE', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Macchiato', 'BLACK COFFEE', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Affogato', 'BLACK COFFEE', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Irish americano', 'BLACK COFFEE', 119, true, true, NOW(), NOW());

    -- COLD COFFEE
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Classic Frappe', 'COLD COFFEE', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hazelnut Frappe', 'COLD COFFEE', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Irish Frappe', 'COLD COFFEE', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tiramisu Frappe', 'COLD COFFEE', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chocochip Frappe', 'COLD COFFEE', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Strawberry Frappe', 'COLD COFFEE', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Nutella Frappe', 'COLD COFFEE', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Brownie Frappe', 'COLD COFFEE', 129, true, true, NOW(), NOW());

    -- SHAKES
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Chocolate Shake', 'SHAKES', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Strawberry Shake', 'SHAKES', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Kit kat Shake', 'SHAKES', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Oreo Shake', 'SHAKES', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Nutella Shake', 'SHAKES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Brownie Shake', 'SHAKES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Vanilla Shake', 'SHAKES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Blue berry Shake', 'SHAKES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Butterscotch Shake', 'SHAKES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Blackcurrent Shake', 'SHAKES', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Biscoff Shake', 'SHAKES', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Ferrero rocher Shake', 'SHAKES', 169, true, true, NOW(), NOW());

    -- MOCKTAILS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Classic Lemonade', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Virgin Mojito', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Green Apple Mojito', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Watermelon Mojito', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Blue Lagoon', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Orange Mojito', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Black Current Mojito', 'MOCKTAILS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Red Bull Mojito', 'MOCKTAILS', 159, true, true, NOW(), NOW());

    -- FAST-FOOD COMBO
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Maggi With Mocktail', 'FAST-FOOD COMBO', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Burger With Fries, Coke', 'FAST-FOOD COMBO', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cold Coffee With Sandwich', 'FAST-FOOD COMBO', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Arrabiata Pasta With Coke & Garlic Bread', 'FAST-FOOD COMBO', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Margherita Pizza With Cold Drink', 'FAST-FOOD COMBO', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hot Coffee With French Fries', 'FAST-FOOD COMBO', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Burger + Hot Regular Coffee', 'FAST-FOOD COMBO', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cappuccino/latte With Veg Maggi', 'FAST-FOOD COMBO', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Grilled Sandwich + Hot Coffee', 'FAST-FOOD COMBO', 149, true, true, NOW(), NOW());

    RAISE NOTICE 'Amor menu updated successfully.';
END $$;

