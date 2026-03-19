-- Update Banna's Chowki Menu
-- This script removes all existing menu items and adds the new menu with updated prices, names, and categories

-- Step 1: Get the cafe ID for Banna's Chowki
DO $$
DECLARE
    cafe_id_var UUID;
    deleted_count INTEGER;
BEGIN
    -- Find the cafe
    SELECT id INTO cafe_id_var
    FROM cafes
    WHERE LOWER(name) LIKE '%banna%chowki%' OR LOWER(name) LIKE '%bannas%chowki%'
    LIMIT 1;
    
    IF cafe_id_var IS NULL THEN
        RAISE EXCEPTION 'Cafe "Banna''s Chowki" not found!';
    END IF;
    
    RAISE NOTICE 'Found cafe: % (ID: %)', (SELECT name FROM cafes WHERE id = cafe_id_var), cafe_id_var;
    
    -- Step 2: Delete all existing menu items for this cafe
    DELETE FROM menu_items WHERE cafe_id = cafe_id_var;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RAISE NOTICE 'Deleted % existing menu items', deleted_count;
    
    -- Step 3: Insert all new menu items
    -- TANDOOR-E-KHAAS (VEG)
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Paneer Tikka', 'TANDOOR-E-KHAAS (VEG)', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Malai Tikka', 'TANDOOR-E-KHAAS (VEG)', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Achari Tikka', 'TANDOOR-E-KHAAS (VEG)', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Hariyali Tikka', 'TANDOOR-E-KHAAS (VEG)', 219, true, true, NOW(), NOW()),
    (cafe_id_var, 'Peshawari Paneer Tikka', 'TANDOOR-E-KHAAS (VEG)', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Double Tikka Mushroom', 'TANDOOR-E-KHAAS (VEG)', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hara Bhara Kabab', 'TANDOOR-E-KHAAS (VEG)', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Dahi Kabab', 'TANDOOR-E-KHAAS (VEG)', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chowki Veg Platter', 'TANDOOR-E-KHAAS (VEG)', 349, true, true, NOW(), NOW());
    
    -- INDO-CHINESE VEG STARTERS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Chilli Paneer', 'INDO-CHINESE VEG STARTERS', 219, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Mushroom', 'INDO-CHINESE VEG STARTERS', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Potato', 'INDO-CHINESE VEG STARTERS', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Honey Chilli Potato', 'INDO-CHINESE VEG STARTERS', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer 65', 'INDO-CHINESE VEG STARTERS', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Spring Rolls', 'INDO-CHINESE VEG STARTERS', 119, true, true, NOW(), NOW());
    
    -- TANDOOR-E-KHAAS (NON-VEG)
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Chilli Chicken', 'TANDOOR-E-KHAAS (NON-VEG)', 249, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Lollipop (4 pcs)', 'TANDOOR-E-KHAAS (NON-VEG)', 299, false, true, NOW(), NOW()),
    (cafe_id_var, 'Fried Chicken (8 pcs)', 'TANDOOR-E-KHAAS (NON-VEG)', 239, false, true, NOW(), NOW()),
    (cafe_id_var, 'Roasted Chicken (Half)', 'TANDOOR-E-KHAAS (NON-VEG)', 249, false, true, NOW(), NOW()),
    (cafe_id_var, 'Roasted Chicken (Full)', 'TANDOOR-E-KHAAS (NON-VEG)', 449, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afghani Chicken (Half)', 'TANDOOR-E-KHAAS (NON-VEG)', 269, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afghani Chicken (Full)', 'TANDOOR-E-KHAAS (NON-VEG)', 469, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka (Half)', 'TANDOOR-E-KHAAS (NON-VEG)', 259, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka (Full)', 'TANDOOR-E-KHAAS (NON-VEG)', 459, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Malai Tikka (Half)', 'TANDOOR-E-KHAAS (NON-VEG)', 269, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Malai Tikka (Full)', 'TANDOOR-E-KHAAS (NON-VEG)', 519, false, true, NOW(), NOW()),
    (cafe_id_var, 'Tandoori Chicken (4 pcs)', 'TANDOOR-E-KHAAS (NON-VEG)', 299, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Seekh Kabab', 'TANDOOR-E-KHAAS (NON-VEG)', 299, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chowki Special Non-Veg Platter', 'TANDOOR-E-KHAAS (NON-VEG)', 499, false, true, NOW(), NOW());
    
    -- SOYA CHAAP JUNCTION
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Afghani Chaap (Half)', 'SOYA CHAAP JUNCTION', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Afghani Chaap (Full)', 'SOYA CHAAP JUNCTION', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Malai Chaap (Half)', 'SOYA CHAAP JUNCTION', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Malai Chaap (Full)', 'SOYA CHAAP JUNCTION', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Masala Chaap (Half)', 'SOYA CHAAP JUNCTION', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Masala Chaap (Full)', 'SOYA CHAAP JUNCTION', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hariyali Chaap (Half)', 'SOYA CHAAP JUNCTION', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hariyali Chaap (Full)', 'SOYA CHAAP JUNCTION', 259, true, true, NOW(), NOW()),
    (cafe_id_var, 'Achari Chaap (Half)', 'SOYA CHAAP JUNCTION', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Achari Chaap (Full)', 'SOYA CHAAP JUNCTION', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg KFC Chaap', 'SOYA CHAAP JUNCTION', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Garlic Chaap', 'SOYA CHAAP JUNCTION', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Peshawari Chaap', 'SOYA CHAAP JUNCTION', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Kathi Roll', 'SOYA CHAAP JUNCTION', 149, true, true, NOW(), NOW());
    
    -- PANEER-E-DARBAR
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Shahi Paneer (Half)', 'PANEER-E-DARBAR', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Shahi Paneer (Full)', 'PANEER-E-DARBAR', 289, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Butter Masala (Half)', 'PANEER-E-DARBAR', 209, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Butter Masala (Full)', 'PANEER-E-DARBAR', 299, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Tikka Masala (Half)', 'PANEER-E-DARBAR', 239, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Tikka Masala (Full)', 'PANEER-E-DARBAR', 329, true, true, NOW(), NOW()),
    (cafe_id_var, 'Kadhai Paneer (Half)', 'PANEER-E-DARBAR', 209, true, true, NOW(), NOW()),
    (cafe_id_var, 'Kadhai Paneer (Full)', 'PANEER-E-DARBAR', 299, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Pasanda (Half)', 'PANEER-E-DARBAR', 229, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Pasanda (Full)', 'PANEER-E-DARBAR', 319, true, true, NOW(), NOW()),
    (cafe_id_var, 'Matar Paneer (Half)', 'PANEER-E-DARBAR', 219, true, true, NOW(), NOW()),
    (cafe_id_var, 'Matar Paneer (Full)', 'PANEER-E-DARBAR', 309, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Kali Mirch (Half)', 'PANEER-E-DARBAR', 219, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Kali Mirch (Full)', 'PANEER-E-DARBAR', 309, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Bhurji (Half)', 'PANEER-E-DARBAR', 249, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Bhurji (Full)', 'PANEER-E-DARBAR', 349, true, true, NOW(), NOW());
    
    -- CHAAP-E-NAWABI
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Butter Chicken (Half)', 'CHAAP-E-NAWABI', 189, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Butter Chicken (Full)', 'CHAAP-E-NAWABI', 279, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Tawa Chicken (Half)', 'CHAAP-E-NAWABI', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Tawa Chicken (Full)', 'CHAAP-E-NAWABI', 269, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Handi Chicken (Half)', 'CHAAP-E-NAWABI', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Handi Chicken (Full)', 'CHAAP-E-NAWABI', 269, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Nizam-e-Kali Mirch (Half)', 'CHAAP-E-NAWABI', 199, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Nizam-e-Kali Mirch (Full)', 'CHAAP-E-NAWABI', 289, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Lohari Chicken (Half)', 'CHAAP-E-NAWABI', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Lohari Chicken (Full)', 'CHAAP-E-NAWABI', 259, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Kadhai Chicken (Half)', 'CHAAP-E-NAWABI', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Kadhai Chicken (Full)', 'CHAAP-E-NAWABI', 269, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Laal Maas (Half)', 'CHAAP-E-NAWABI', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Laal Maas (Full)', 'CHAAP-E-NAWABI', 259, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Rogan Josh (Half)', 'CHAAP-E-NAWABI', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Rogan Josh (Full)', 'CHAAP-E-NAWABI', 259, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Mutton Curry (Half)', 'CHAAP-E-NAWABI', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Mutton Curry (Full)', 'CHAAP-E-NAWABI', 239, true, true, NOW(), NOW());
    
    -- BASMATI RICE & PULAO
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Steam Rice', 'BASMATI RICE & PULAO', 80, true, true, NOW(), NOW()),
    (cafe_id_var, 'Jeera Rice', 'BASMATI RICE & PULAO', 100, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Fried Rice', 'BASMATI RICE & PULAO', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Fried Rice', 'BASMATI RICE & PULAO', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Fried Rice', 'BASMATI RICE & PULAO', 279, false, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Pulao', 'BASMATI RICE & PULAO', 189, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Fried Rice', 'BASMATI RICE & PULAO', 159, true, true, NOW(), NOW());
    
    -- RAITA & SALADS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Plain Dahi', 'RAITA & SALADS', 60, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Raita', 'RAITA & SALADS', 100, true, true, NOW(), NOW()),
    (cafe_id_var, 'Boondi Raita', 'RAITA & SALADS', 80, true, true, NOW(), NOW()),
    (cafe_id_var, 'Dahi Masala', 'RAITA & SALADS', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chowki Special Raita', 'RAITA & SALADS', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Green Salad', 'RAITA & SALADS', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Onion Salad', 'RAITA & SALADS', 49, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cucumber Salad', 'RAITA & SALADS', 99, true, true, NOW(), NOW());
    
    -- Beverages
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Tea', 'Beverages', 25, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hot Coffee', 'Beverages', 40, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cold Coffee', 'Beverages', 79, true, true, NOW(), NOW()),
    (cafe_id_var, 'Oreo Shake', 'Beverages', 120, true, true, NOW(), NOW()),
    (cafe_id_var, 'KitKat Shake', 'Beverages', 120, true, true, NOW(), NOW()),
    (cafe_id_var, 'Virgin Mojito', 'Beverages', 60, true, true, NOW(), NOW()),
    (cafe_id_var, 'Blue Lagoon', 'Beverages', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Fresh Lime Soda', 'Beverages', 59, true, true, NOW(), NOW()),
    (cafe_id_var, 'Butter Chaas', 'Beverages', 35, true, true, NOW(), NOW()),
    (cafe_id_var, 'Special Chaas', 'Beverages', 49, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hot Milk', 'Beverages', 60, true, true, NOW(), NOW());
    
    -- ORIENTAL WOK & NOODLES
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Noodles', 'ORIENTAL WOK & NOODLES', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Hakka Noodles', 'ORIENTAL WOK & NOODLES', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chilli Garlic Noodles', 'ORIENTAL WOK & NOODLES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Noodles', 'ORIENTAL WOK & NOODLES', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Noodles', 'ORIENTAL WOK & NOODLES', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Singapore Noodles', 'ORIENTAL WOK & NOODLES', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Noodles', 'ORIENTAL WOK & NOODLES', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Noodles', 'ORIENTAL WOK & NOODLES', 249, false, true, NOW(), NOW()),
    (cafe_id_var, 'Egg Chicken Noodles', 'ORIENTAL WOK & NOODLES', 249, false, true, NOW(), NOW());
    
    -- ITALIAN PASTA BAR
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Arrabbiata', 'ITALIAN PASTA BAR', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Alfredo', 'ITALIAN PASTA BAR', 189, true, true, NOW(), NOW()),
    (cafe_id_var, 'Salsa Rosa', 'ITALIAN PASTA BAR', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Baked Pasta', 'ITALIAN PASTA BAR', 179, true, true, NOW(), NOW());
    
    -- CAFÉ GRILL
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Grilled Sandwich', 'CAFÉ GRILL', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Cheese Sandwich', 'CAFÉ GRILL', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Sandwich', 'CAFÉ GRILL', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Loaded Sandwich', 'CAFÉ GRILL', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Veg Burger', 'CAFÉ GRILL', 89, true, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Paneer Burger', 'CAFÉ GRILL', 109, true, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Cheese Burger', 'CAFÉ GRILL', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Chicken Burger', 'CAFÉ GRILL', 139, false, true, NOW(), NOW()),
    (cafe_id_var, 'Crispy Mutton Burger', 'CAFÉ GRILL', 159, false, true, NOW(), NOW()),
    (cafe_id_var, 'Double Patty Veg Burger', 'CAFÉ GRILL', 129, true, true, NOW(), NOW());
    
    -- DESI FRY & SNACKS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Pakoda', 'DESI FRY & SNACKS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Pakoda', 'DESI FRY & SNACKS', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Pakoda', 'DESI FRY & SNACKS', 149, false, true, NOW(), NOW());
    
    -- Momos
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Veg Momos (Steam)', 'Momos', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Momos (Fried)', 'Momos', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Momos (Kurkure)', 'Momos', 149, true, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Momos (Tandoori)', 'Momos', 169, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Momos (Steam)', 'Momos', 119, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Momos (Fried)', 'Momos', 139, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Momos (Kurkure)', 'Momos', 159, true, true, NOW(), NOW()),
    (cafe_id_var, 'Paneer Momos (Tandoori)', 'Momos', 179, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Momos (Steam)', 'Momos', 139, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Momos (Fried)', 'Momos', 169, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Momos (Kurkure)', 'Momos', 189, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Momos (Tandoori)', 'Momos', 209, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Momos (Steam)', 'Momos', 159, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Momos (Fried)', 'Momos', 179, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Momos (Kurkure)', 'Momos', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Momos (Tandoori)', 'Momos', 229, false, true, NOW(), NOW());
    
    -- ROYAL COMBO MEALS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Lal Maas (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 229, false, true, NOW(), NOW()),
    (cafe_id_var, 'Lal Maas (Naan)', 'ROYAL COMBO MEALS', 259, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Mutton (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 239, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Mutton (Naan)', 'ROYAL COMBO MEALS', 269, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Curry (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 209, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Curry (Naan)', 'ROYAL COMBO MEALS', 239, false, true, NOW(), NOW()),
    (cafe_id_var, 'Keema Kaleji (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 249, false, true, NOW(), NOW()),
    (cafe_id_var, 'Keema Kaleji (Naan)', 'ROYAL COMBO MEALS', 279, false, true, NOW(), NOW()),
    (cafe_id_var, 'Kashmiri Mutton (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 249, false, true, NOW(), NOW()),
    (cafe_id_var, 'Kashmiri Mutton (Naan)', 'ROYAL COMBO MEALS', 279, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Rogan Josh (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 229, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Rogan Josh (Naan)', 'ROYAL COMBO MEALS', 259, false, true, NOW(), NOW()),
    (cafe_id_var, 'Butter Chicken (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 189, false, true, NOW(), NOW()),
    (cafe_id_var, 'Butter Chicken (Naan)', 'ROYAL COMBO MEALS', 219, false, true, NOW(), NOW()),
    (cafe_id_var, 'Tawa Chicken (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 189, false, true, NOW(), NOW()),
    (cafe_id_var, 'Tawa Chicken (Naan)', 'ROYAL COMBO MEALS', 219, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Curry (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 159, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Curry (Naan)', 'ROYAL COMBO MEALS', 189, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka Masala (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 169, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka Masala (Naan)', 'ROYAL COMBO MEALS', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Chicken (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 179, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Chicken (Naan)', 'ROYAL COMBO MEALS', 209, false, true, NOW(), NOW()),
    (cafe_id_var, 'Noor-e-Kali Mirch (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Noor-e-Kali Mirch (Naan)', 'ROYAL COMBO MEALS', 229, false, true, NOW(), NOW()),
    (cafe_id_var, 'Murg Gul-e-Marg (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Murg Gul-e-Marg (Naan)', 'ROYAL COMBO MEALS', 229, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afghani Chicken (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 189, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afghani Chicken (Naan)', 'ROYAL COMBO MEALS', 219, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Keema (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 169, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Keema (Naan)', 'ROYAL COMBO MEALS', 199, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Changezi (Tandoori Roti 2)', 'ROYAL COMBO MEALS', 159, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Changezi (Naan)', 'ROYAL COMBO MEALS', 189, false, true, NOW(), NOW());
    
    -- EGG & SOUPS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Egg Curry', 'EGG & SOUPS', 119, false, true, NOW(), NOW()),
    (cafe_id_var, 'Egg Bhurji', 'EGG & SOUPS', 79, false, true, NOW(), NOW()),
    (cafe_id_var, 'Veg Soup', 'EGG & SOUPS', 99, true, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Soup', 'EGG & SOUPS', 119, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Soup', 'EGG & SOUPS', 139, false, true, NOW(), NOW());
    
    -- CHICKEN STARTERS
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Chicken Drumstick (Tom & Jerry)', 'CHICKEN STARTERS', 249, false, true, NOW(), NOW());
    
    -- TANDOOR KI ROTIYAAN
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Tandoori Roti (w/o butter)', 'TANDOOR KI ROTIYAAN', 12, true, true, NOW(), NOW()),
    (cafe_id_var, 'Tandoori Roti (butter)', 'TANDOOR KI ROTIYAAN', 15, true, true, NOW(), NOW()),
    (cafe_id_var, 'Missi Roti', 'TANDOOR KI ROTIYAAN', 30, true, true, NOW(), NOW()),
    (cafe_id_var, 'Stuff Naan', 'TANDOOR KI ROTIYAAN', 80, true, true, NOW(), NOW()),
    (cafe_id_var, 'Garlic Naan', 'TANDOOR KI ROTIYAAN', 70, true, true, NOW(), NOW()),
    (cafe_id_var, 'Laccha Paratha', 'TANDOOR KI ROTIYAAN', 30, true, true, NOW(), NOW()),
    (cafe_id_var, 'Butter Naan', 'TANDOOR KI ROTIYAAN', 50, true, true, NOW(), NOW()),
    (cafe_id_var, 'Plain Naan', 'TANDOOR KI ROTIYAAN', 40, true, true, NOW(), NOW()),
    (cafe_id_var, 'Pudina Paratha', 'TANDOOR KI ROTIYAAN', 50, true, true, NOW(), NOW()),
    (cafe_id_var, 'Banna''s Spl. Mix Basket (1 Naan + 1 Laccha Paratha + 2 Tandoori Roti + 1 Missi Roti)', 'TANDOOR KI ROTIYAAN', 129, true, true, NOW(), NOW()),
    (cafe_id_var, 'Stuff Kulcha', 'TANDOOR KI ROTIYAAN', 80, true, true, NOW(), NOW());
    
    -- MURG-E-KHAAS (CHICKEN CURRIES)
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Butter Chicken (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 379, false, true, NOW(), NOW()),
    (cafe_id_var, 'Butter Chicken (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 589, false, true, NOW(), NOW()),
    (cafe_id_var, 'Tawa Chicken (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 339, false, true, NOW(), NOW()),
    (cafe_id_var, 'Tawa Chicken (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Curry (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 329, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Curry (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 539, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka Masala (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 379, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Tikka Masala (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 589, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Chicken (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 349, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Chicken (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 559, false, true, NOW(), NOW()),
    (cafe_id_var, 'Noor-e-Kali Mirch (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 379, false, true, NOW(), NOW()),
    (cafe_id_var, 'Noor-e-Kali Mirch (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 589, false, true, NOW(), NOW()),
    (cafe_id_var, 'Murg Gul-e-Marg (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 349, false, true, NOW(), NOW()),
    (cafe_id_var, 'Murg Gul-e-Marg (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Keema (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 389, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Keema (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 599, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afgani Chicken (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 369, false, true, NOW(), NOW()),
    (cafe_id_var, 'Afgani Chicken (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 579, false, true, NOW(), NOW()),
    (cafe_id_var, 'Rara Chicken (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 399, false, true, NOW(), NOW()),
    (cafe_id_var, 'Rara Chicken (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 609, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Chengezi (Half)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 359, false, true, NOW(), NOW()),
    (cafe_id_var, 'Chicken Chengezi (Full)', 'MURG-E-KHAAS (CHICKEN CURRIES)', 589, false, true, NOW(), NOW());
    
    -- MUTTON DARBAR
    INSERT INTO menu_items (cafe_id, name, category, price, is_vegetarian, is_available, created_at, updated_at) VALUES
    (cafe_id_var, 'Lal Maas (Half)', 'MUTTON DARBAR', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Lal Maas (Full)', 'MUTTON DARBAR', 999, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Mutton (Half)', 'MUTTON DARBAR', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Handi Mutton (Full)', 'MUTTON DARBAR', 999, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Curry (Half)', 'MUTTON DARBAR', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Curry (Full)', 'MUTTON DARBAR', 999, false, true, NOW(), NOW()),
    (cafe_id_var, 'Keema Kaleji (Half)', 'MUTTON DARBAR', 499, false, true, NOW(), NOW()),
    (cafe_id_var, 'Keema Kaleji (Full)', 'MUTTON DARBAR', 899, false, true, NOW(), NOW()),
    (cafe_id_var, 'Kashmiri Mutton (Half)', 'MUTTON DARBAR', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Kashmiri Mutton (Full)', 'MUTTON DARBAR', 999, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Rogan Josh (Half)', 'MUTTON DARBAR', 549, false, true, NOW(), NOW()),
    (cafe_id_var, 'Mutton Rogan Josh (Full)', 'MUTTON DARBAR', 999, false, true, NOW(), NOW());
    
    -- Count inserted items
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RAISE NOTICE 'Inserted % new menu items', deleted_count;
    
    -- Final count
    SELECT COUNT(*) INTO deleted_count FROM menu_items WHERE cafe_id = cafe_id_var;
    RAISE NOTICE 'Total menu items for Banna''s Chowki: %', deleted_count;
    
    RAISE NOTICE '✅ Menu update completed successfully!';
    
END $$;
