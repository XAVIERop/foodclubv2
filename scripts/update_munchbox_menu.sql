-- =====================================================
-- UPDATE MUNCH BOX MENU
-- =====================================================
-- This script removes all existing menu items for Munch Box
-- and adds the new menu items based on the provided menu
-- =====================================================

-- Step 1: Find Munch Box cafe ID
DO $$
DECLARE
  v_cafe_id UUID;
BEGIN
  -- Find Munch Box cafe
  SELECT id INTO v_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%munch%box%'
     OR LOWER(name) = 'munch box'
     OR LOWER(name) = 'munchbox'
  LIMIT 1;
  
  IF v_cafe_id IS NULL THEN
    RAISE EXCEPTION 'Munch Box cafe not found. Please check the cafe name.';
    END IF;
    
  RAISE NOTICE 'Found Munch Box cafe ID: %', v_cafe_id;
  
  -- Step 2: Delete all existing menu items for this cafe
  DELETE FROM public.menu_items
  WHERE cafe_id = v_cafe_id;
  
  RAISE NOTICE 'Deleted all existing menu items for Munch Box';
  
  -- Step 3: Insert new menu items
  
  -- PIZZA Section (9 inch and 11 inch sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Peppy Paneer 9 inch', 'Peppy paneer pizza 9 inch', 150, 'PIZZA', true),
    (v_cafe_id, 'Peppy Paneer 11 inch', 'Peppy paneer pizza 11 inch', 250, 'PIZZA', true),
    (v_cafe_id, 'Farm Fresh 9 inch', 'Farm fresh pizza 9 inch', 160, 'PIZZA', true),
    (v_cafe_id, 'Farm Fresh 11 inch', 'Farm fresh pizza 11 inch', 260, 'PIZZA', true),
    (v_cafe_id, 'Veggie Supreme 9 inch', 'Veggie supreme pizza 9 inch', 160, 'PIZZA', true),
    (v_cafe_id, 'Veggie Supreme 11 inch', 'Veggie supreme pizza 11 inch', 260, 'PIZZA', true),
    (v_cafe_id, 'Margherita 9 inch', 'Margherita pizza 9 inch', 150, 'PIZZA', true),
    (v_cafe_id, 'Margherita 11 inch', 'Margherita pizza 11 inch', 250, 'PIZZA', true),
    (v_cafe_id, 'Tandoori Paneer Pizza 9 inch', 'Tandoori paneer pizza 9 inch', 170, 'PIZZA', true),
    (v_cafe_id, 'Tandoori Paneer Pizza 11 inch', 'Tandoori paneer pizza 11 inch', 310, 'PIZZA', true),
    (v_cafe_id, 'Say Cheese 9 inch', 'Say cheese pizza 9 inch', 150, 'PIZZA', true),
    (v_cafe_id, 'Say Cheese 11 inch', 'Say cheese pizza 11 inch', 250, 'PIZZA', true),
    (v_cafe_id, 'Cheese Corn & Jala Peno 9 inch', 'Cheese corn & jala peno pizza 9 inch', 170, 'PIZZA', true),
    (v_cafe_id, 'Cheese Corn & Jala Peno 11 inch', 'Cheese corn & jala peno pizza 11 inch', 310, 'PIZZA', true),
    (v_cafe_id, 'Margherita Loaded 9 inch', 'Margherita loaded pizza 9 inch', 150, 'PIZZA', true),
    (v_cafe_id, 'Margherita Loaded 11 inch', 'Margherita loaded pizza 11 inch', 250, 'PIZZA', true),
    (v_cafe_id, 'Special Makhani 9 inch', 'Special makhani pizza 9 inch', 170, 'PIZZA', true),
    (v_cafe_id, 'Special Makhani 11 inch', 'Special makhani pizza 11 inch', 320, 'PIZZA', true),
    (v_cafe_id, 'Hawaiian 9 inch', 'Hawaiian pizza 9 inch', 200, 'PIZZA', true),
    (v_cafe_id, 'Hawaiian 11 inch', 'Hawaiian pizza 11 inch', 350, 'PIZZA', true);
  
  -- CHAAT KA SWAG Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Dahi Puri', 'Dahi puri', 60, 'CHAAT KA SWAG', true),
    (v_cafe_id, 'Papadi Chaat', 'Papadi chaat', 70, 'CHAAT KA SWAG', true),
    (v_cafe_id, 'Bhalla Papdi Chaat', 'Bhalla papdi chaat', 90, 'CHAAT KA SWAG', true),
    (v_cafe_id, 'Dahi Vada', 'Dahi vada', 90, 'CHAAT KA SWAG', true),
    (v_cafe_id, 'Kanji Vada', 'Kanji vada', 80, 'CHAAT KA SWAG', true),
    (v_cafe_id, 'Raj Kachori', 'Raj kachori', 110, 'CHAAT KA SWAG', true);
  
  -- BOMBAY MASALA CHAAT Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Vada Paav', 'Vada paav', 30, 'BOMBAY MASALA CHAAT', true),
    (v_cafe_id, 'Paav Bhaji', 'Paav bhaji', 90, 'BOMBAY MASALA CHAAT', true),
    (v_cafe_id, 'Cheese Paav Bhaji', 'Cheese paav bhaji', 120, 'BOMBAY MASALA CHAAT', true),
    (v_cafe_id, 'Extra Paav', 'Extra paav', 20, 'BOMBAY MASALA CHAAT', true),
    (v_cafe_id, 'Extra Cheese', 'Extra cheese', 20, 'BOMBAY MASALA CHAAT', true),
    (v_cafe_id, 'Masala Paav', 'Masala paav', 40, 'BOMBAY MASALA CHAAT', true);
  
  -- Dilli Ki Chaat Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Chhole Bhature', 'Chhole bhature', 110, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Aloo Tikki Chaat', 'Aloo tikki chaat', 50, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Chhole Tikki Chaat', 'Chhole tikki chaat', 70, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Chhole Kulche', 'Chhole kulche', 60, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Paneer Pakoda', 'Paneer pakoda', 130, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Extra Kulcha', 'Extra kulcha', 15, 'Dilli Ki Chaat', true),
    (v_cafe_id, 'Extra Bhatura', 'Extra bhatura', 40, 'Dilli Ki Chaat', true);
  
  -- WRAPS Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Creamy Cheese Potato', 'Creamy cheese potato wrap', 130, 'WRAPS', true),
    (v_cafe_id, 'Peri-Peri Veg', 'Peri-peri veg wrap', 120, 'WRAPS', true),
    (v_cafe_id, 'Cheesy Veg', 'Cheesy veg wrap', 130, 'WRAPS', true),
    (v_cafe_id, 'Veg Peri-Peri Fusion', 'Veg peri-peri fusion wrap', 130, 'WRAPS', true),
    (v_cafe_id, 'Paneer Fusion', 'Paneer fusion wrap', 140, 'WRAPS', true),
    (v_cafe_id, 'Zesty Paneer', 'Zesty paneer wrap', 150, 'WRAPS', true),
    (v_cafe_id, 'Mexican Tortilla', 'Mexican tortilla wrap', 140, 'WRAPS', true);
  
  -- FRIES Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'French Fries', 'French fries', 179, 'FRIES', true),
    (v_cafe_id, 'Peri-Peri Fries', 'Peri-peri fries', 189, 'FRIES', true),
    (v_cafe_id, 'Cheesy Fries', 'Cheesy fries', 199, 'FRIES', true);
  
  -- SANDWICH Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Veg Sandwich', 'Vegetable sandwich', 60, 'SANDWICH', true),
    (v_cafe_id, 'Cheese Veg Sandwich', 'Cheese vegetable sandwich', 90, 'SANDWICH', true),
    (v_cafe_id, 'Grilled Veg Sandwich', 'Grilled vegetable sandwich', 110, 'SANDWICH', true);
  
  -- BURGER Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Crispy Veg', 'Crispy veg burger', 169, 'BURGER', true),
    (v_cafe_id, 'Peri-Peri Veg', 'Peri-peri veg burger', 169, 'BURGER', true),
    (v_cafe_id, 'Cheesy Veg', 'Cheesy veg burger', 179, 'BURGER', true),
    (v_cafe_id, 'Cottage Veg', 'Cottage veg burger', 189, 'BURGER', true),
    (v_cafe_id, 'Caramelized Onion', 'Caramelized onion burger', 169, 'BURGER', true);
  
  -- JUICE Section (M/L sizes - creating separate items)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Pineapple Juice (M)', 'Pineapple juice medium', 50, 'JUICE', true),
    (v_cafe_id, 'Pineapple Juice (L)', 'Pineapple juice large', 70, 'JUICE', true),
    (v_cafe_id, 'Watermelon Juice (M)', 'Watermelon juice medium (seasonal)', 50, 'JUICE', true),
    (v_cafe_id, 'Watermelon Juice (L)', 'Watermelon juice large (seasonal)', 70, 'JUICE', true),
    (v_cafe_id, 'Carrot Juice (M)', 'Carrot juice medium (seasonal)', 50, 'JUICE', true),
    (v_cafe_id, 'Carrot Juice (L)', 'Carrot juice large (seasonal)', 70, 'JUICE', true),
    (v_cafe_id, 'Orange Juice (M)', 'Orange juice medium (seasonal)', 60, 'JUICE', true),
    (v_cafe_id, 'Orange Juice (L)', 'Orange juice large (seasonal)', 80, 'JUICE', true),
    (v_cafe_id, 'Mango Juice (M)', 'Mango juice medium', 60, 'JUICE', true),
    (v_cafe_id, 'Mango Juice (L)', 'Mango juice large', 80, 'JUICE', true),
    (v_cafe_id, 'Papaya Juice (M)', 'Papaya juice medium', 60, 'JUICE', true),
    (v_cafe_id, 'Papaya Juice (L)', 'Papaya juice large', 80, 'JUICE', true),
    (v_cafe_id, 'Beal Juice (M)', 'Beal juice medium', 60, 'JUICE', true),
    (v_cafe_id, 'Beal Juice (L)', 'Beal juice large', 80, 'JUICE', true),
    (v_cafe_id, 'Black Grapes Juice (M)', 'Black grapes juice medium (seasonal)', 60, 'JUICE', true),
    (v_cafe_id, 'Black Grapes Juice (L)', 'Black grapes juice large (seasonal)', 80, 'JUICE', true),
    (v_cafe_id, 'Kiwi Juice (M)', 'Kiwi juice medium (seasonal)', 60, 'JUICE', true),
    (v_cafe_id, 'Kiwi Juice (L)', 'Kiwi juice large (seasonal)', 80, 'JUICE', true),
    (v_cafe_id, 'Pomegranate Juice (M)', 'Pomegranate juice medium', 80, 'JUICE', true),
    (v_cafe_id, 'Pomegranate Juice (L)', 'Pomegranate juice large', 90, 'JUICE', true),
    (v_cafe_id, 'Strawberry Juice (M)', 'Strawberry juice medium (seasonal)', 70, 'JUICE', true),
    (v_cafe_id, 'Strawberry Juice (L)', 'Strawberry juice large (seasonal)', 90, 'JUICE', true),
    (v_cafe_id, 'Apple Juice (M)', 'Apple juice medium', 80, 'JUICE', true),
    (v_cafe_id, 'Apple Juice (L)', 'Apple juice large', 90, 'JUICE', true),
    (v_cafe_id, 'Mix Fruit Juice (M)', 'Mix fruit juice medium', 70, 'JUICE', true),
    (v_cafe_id, 'Mix Fruit Juice (L)', 'Mix fruit juice large', 90, 'JUICE', true);
  
  -- FRUIT SHAKES Section (M/L sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Banana Shake (M)', 'Banana shake medium', 60, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Banana Shake (L)', 'Banana shake large', 80, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Beal Shake (M)', 'Beal shake medium (seasonal)', 60, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Beal Shake (L)', 'Beal shake large (seasonal)', 80, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Papaya Shake (M)', 'Papaya shake medium', 60, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Papaya Shake (L)', 'Papaya shake large', 80, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Mango Shake (M)', 'Mango shake medium (seasonal)', 70, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Mango Shake (L)', 'Mango shake large (seasonal)', 80, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Pineapple Shake (M)', 'Pineapple shake medium', 70, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Pineapple Shake (L)', 'Pineapple shake large', 90, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Strawberry Shake (M)', 'Strawberry shake medium (seasonal)', 70, 'FRUIT SHAKES', true),
    (v_cafe_id, 'Strawberry Shake (L)', 'Strawberry shake large (seasonal)', 90, 'FRUIT SHAKES', true);
  
  -- LASSI/KULHAD Section (M/L sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Lassi (M)', 'Lassi medium', 50, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Lassi (L)', 'Lassi large', 70, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Lassi (M)', 'Flavored lassi medium', 60, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Lassi (L)', 'Flavored lassi large', 80, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Ice-cream Lassi (M)', 'Ice-cream lassi medium', 70, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Ice-cream Lassi (L)', 'Ice-cream lassi large', 90, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Ice-cream Lassi (M)', 'Flavored ice-cream lassi medium', 70, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Ice-cream Lassi (L)', 'Flavored ice-cream lassi large', 90, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Lassi - Rose (M)', 'Flavored lassi rose medium', 70, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Flavored Lassi - Rose (L)', 'Flavored lassi rose large', 90, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Masala Chach (M)', 'Masala chach medium (seasonal)', 40, 'LASSI/KULHAD', true),
    (v_cafe_id, 'Masala Chach (L)', 'Masala chach large (seasonal)', 60, 'LASSI/KULHAD', true);
  
  -- LEMON SPICY Section (M/L sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Nimbu Pani (M)', 'Nimbu pani medium', 40, 'LEMON SPICY', true),
    (v_cafe_id, 'Nimbu Pani (L)', 'Nimbu pani large', 60, 'LEMON SPICY', true),
    (v_cafe_id, 'Nimbu Soda (M)', 'Nimbu soda medium', 60, 'LEMON SPICY', true),
    (v_cafe_id, 'Nimbu Soda (L)', 'Nimbu soda large', 80, 'LEMON SPICY', true),
    (v_cafe_id, 'Ice Tea (M)', 'Ice tea medium', 40, 'LEMON SPICY', true),
    (v_cafe_id, 'Ice Tea (L)', 'Ice tea large', 60, 'LEMON SPICY', true),
    (v_cafe_id, 'Ice Tea With Soda (M)', 'Ice tea with soda medium', 50, 'LEMON SPICY', true),
    (v_cafe_id, 'Ice Tea With Soda (L)', 'Ice tea with soda large', 70, 'LEMON SPICY', true);
  
  -- SHAKES Section (M/L sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Oreo Shake (M)', 'Oreo shake medium', 70, 'SHAKES', true),
    (v_cafe_id, 'Oreo Shake (L)', 'Oreo shake large', 90, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Oreo Shake (M)', 'Chocolate oreo shake medium', 80, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Oreo Shake (L)', 'Chocolate oreo shake large', 100, 'SHAKES', true),
    (v_cafe_id, 'Kitkat Oreo Shake (M)', 'Kitkat oreo shake medium', 90, 'SHAKES', true),
    (v_cafe_id, 'Kitkat Oreo Shake (L)', 'Kitkat oreo shake large', 110, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Brownie Shake (M)', 'Chocolate brownie shake medium', 90, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Brownie Shake (L)', 'Chocolate brownie shake large', 110, 'SHAKES', true),
    (v_cafe_id, 'Bournvita Shake (M)', 'Bournvita shake medium', 80, 'SHAKES', true),
    (v_cafe_id, 'Bournvita Shake (L)', 'Bournvita shake large', 100, 'SHAKES', true),
    (v_cafe_id, 'Kitkat Shake (M)', 'Kitkat shake medium', 80, 'SHAKES', true),
    (v_cafe_id, 'Kitkat Shake (L)', 'Kitkat shake large', 100, 'SHAKES', true),
    (v_cafe_id, 'Cold Coffee (M)', 'Cold coffee medium', 60, 'SHAKES', true),
    (v_cafe_id, 'Cold Coffee (L)', 'Cold coffee large', 80, 'SHAKES', true),
    (v_cafe_id, 'Blue Berry Shake (M)', 'Blue berry shake medium', 70, 'SHAKES', true),
    (v_cafe_id, 'Blue Berry Shake (L)', 'Blue berry shake large', 90, 'SHAKES', true),
    (v_cafe_id, 'Vanilla Shake (M)', 'Vanilla shake medium', 60, 'SHAKES', true),
    (v_cafe_id, 'Vanilla Shake (L)', 'Vanilla shake large', 80, 'SHAKES', true),
    (v_cafe_id, 'Rose Shake (M)', 'Rose shake medium', 60, 'SHAKES', true),
    (v_cafe_id, 'Rose Shake (L)', 'Rose shake large', 80, 'SHAKES', true),
    (v_cafe_id, 'Black Current Shake (M)', 'Black current shake medium', 60, 'SHAKES', true),
    (v_cafe_id, 'Black Current Shake (L)', 'Black current shake large', 80, 'SHAKES', true),
    (v_cafe_id, 'Butter Scotch Shake (M)', 'Butter scotch shake medium', 70, 'SHAKES', true),
    (v_cafe_id, 'Butter Scotch Shake (L)', 'Butter scotch shake large', 90, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Shake (M)', 'Chocolate shake medium', 70, 'SHAKES', true),
    (v_cafe_id, 'Chocolate Shake (L)', 'Chocolate shake large', 90, 'SHAKES', true),
    (v_cafe_id, 'Badam/Thandai Shake (M)', 'Badam/thandai shake medium', 70, 'SHAKES', true),
    (v_cafe_id, 'Badam/Thandai Shake (L)', 'Badam/thandai shake large', 100, 'SHAKES', true),
    (v_cafe_id, 'Pan Bahar Shake (M)', 'Pan bahar shake medium', 60, 'SHAKES', true),
    (v_cafe_id, 'Pan Bahar Shake (L)', 'Pan bahar shake large', 80, 'SHAKES', true);
  
  -- MOCKTAILS Section (M/L sizes)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Mint Mojito (M)', 'Mint mojito medium', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Mint Mojito (L)', 'Mint mojito large', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Green Apple Soda (M)', 'Green apple soda medium', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Green Apple Soda (L)', 'Green apple soda large', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Blue Lagoon (M)', 'Blue lagoon medium', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Blue Lagoon (L)', 'Blue lagoon large', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Watermelon Soda (M)', 'Watermelon soda medium', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Watermelon Soda (L)', 'Watermelon soda large', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Mix Fruit Mocktail (M)', 'Mix fruit mocktail medium', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Mix Fruit Mocktail (L)', 'Mix fruit mocktail large', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Aam Panna (M)', 'Aam panna medium (seasonal)', 60, 'MOCKTAILS', true),
    (v_cafe_id, 'Aam Panna (L)', 'Aam panna large (seasonal)', 80, 'MOCKTAILS', true),
    (v_cafe_id, 'Kala Khatta (M)', 'Kala khatta medium', 50, 'MOCKTAILS', true),
    (v_cafe_id, 'Kala Khatta (L)', 'Kala khatta large', 70, 'MOCKTAILS', true),
    (v_cafe_id, 'Bubblegum (M)', 'Bubblegum medium', 50, 'MOCKTAILS', true),
    (v_cafe_id, 'Bubblegum (L)', 'Bubblegum large', 70, 'MOCKTAILS', true);
  
  -- HOT Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Tea', 'Tea', 20, 'HOT', true),
    (v_cafe_id, 'Kulad Tea (M)', 'Kulad tea medium', 20, 'HOT', true),
    (v_cafe_id, 'Kulad Tea (L)', 'Kulad tea large', 30, 'HOT', true),
    (v_cafe_id, 'Hot Coffee', 'Hot coffee', 20, 'HOT', true),
    (v_cafe_id, 'Hot Milk', 'Hot milk', 40, 'HOT', true),
    (v_cafe_id, 'Hot Chocolate Milk', 'Hot chocolate milk', 60, 'HOT', true),
    (v_cafe_id, 'Turmeric Milk', 'Turmeric milk', 50, 'HOT', true),
    (v_cafe_id, 'Flavour Milk', 'Flavour milk (Kesariya Badam, Chocolate)', 50, 'HOT', true);
  
  RAISE NOTICE 'Successfully inserted all new menu items for Munch Box';
  RAISE NOTICE 'Total items inserted: %', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = v_cafe_id);
  
END $$;

-- Verification: Show all menu items for Munch Box
SELECT 
  category,
  name,
  price,
  is_available
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%munch%box%' OR LOWER(name) = 'munch box' OR LOWER(name) = 'munchbox' LIMIT 1)
ORDER BY category, name;
