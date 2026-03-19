-- =====================================================
-- UPDATE PUNJABI TADKA MENU
-- =====================================================
-- This script removes all existing menu items for Punjabi Tadka
-- and adds the new menu items based on the provided menu
-- =====================================================

-- Step 1: Find Punjabi Tadka cafe ID
DO $$
DECLARE
  v_cafe_id UUID;
BEGIN
  -- Find Punjabi Tadka cafe
  SELECT id INTO v_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%punjabi%tadka%'
     OR LOWER(name) = 'punjabi tadka'
  LIMIT 1;
  
  IF v_cafe_id IS NULL THEN
    RAISE EXCEPTION 'Punjabi Tadka cafe not found. Please check the cafe name.';
    END IF;
    
  RAISE NOTICE 'Found Punjabi Tadka cafe ID: %', v_cafe_id;
  
  -- Step 2: Delete all existing menu items for this cafe
  DELETE FROM public.menu_items
  WHERE cafe_id = v_cafe_id;
  
  RAISE NOTICE 'Deleted all existing menu items for Punjabi Tadka';
  
  -- Step 3: Insert new menu items
  
  -- TANDOOR Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Plain Roti', 'Plain roti', 15, 'TANDOOR', true),
    (v_cafe_id, 'Butter Roti', 'Butter roti', 20, 'TANDOOR', true),
    (v_cafe_id, 'Tandoori Roti', 'Tandoori roti', 20, 'TANDOOR', true),
    (v_cafe_id, 'Naan Plain', 'Plain naan', 60, 'TANDOOR', true),
    (v_cafe_id, 'Naan Butter', 'Butter naan', 70, 'TANDOOR', true),
    (v_cafe_id, 'Garlic Naan', 'Garlic naan', 75, 'TANDOOR', true),
    (v_cafe_id, 'Cheese Garlic Naan', 'Cheese garlic naan', 90, 'TANDOOR', true),
    (v_cafe_id, 'Chur Chur Naan', 'Chur chur naan', 90, 'TANDOOR', true),
    (v_cafe_id, 'Tandoori Paratha (Aloo Pyaz)', 'Tandoori paratha with aloo pyaz', 70, 'TANDOOR', true),
    (v_cafe_id, 'Paneer Paratha', 'Paneer paratha', 90, 'TANDOOR', true),
    (v_cafe_id, 'Mix Paratha', 'Mix paratha', 85, 'TANDOOR', true),
    (v_cafe_id, 'Cheese Paneer Paratha', 'Cheese paneer paratha', 100, 'TANDOOR', true),
    (v_cafe_id, 'Amritsari Kulcha with Chhole', 'Amritsari kulcha with chhole', 119, 'TANDOOR', true),
    (v_cafe_id, 'Amritsari Kulcha', 'Amritsari kulcha', 99, 'TANDOOR', true),
    (v_cafe_id, 'Stuffed Kulcha', 'Stuffed kulcha', 80, 'TANDOOR', true),
    (v_cafe_id, 'Laccha Paratha', 'Laccha paratha', 60, 'TANDOOR', true),
    (v_cafe_id, 'Laccha Paratha Plain', 'Plain laccha paratha', 50, 'TANDOOR', true),
    (v_cafe_id, 'Pudeena Paratha', 'Pudeena paratha', 90, 'TANDOOR', true),
    (v_cafe_id, 'Rumani Roti', 'Rumani roti', 15, 'TANDOOR', true),
    (v_cafe_id, 'Rumani Butter Roti', 'Rumani butter roti', 25, 'TANDOOR', true);
  
  -- Main Course Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Dal Tadka', 'Dal tadka', 160, 'Main Course', true),
    (v_cafe_id, 'Dal Makhani', 'Dal makhani', 220, 'Main Course', true),
    (v_cafe_id, 'Mix Veg', 'Mix vegetable curry', 220, 'Main Course', true),
    (v_cafe_id, 'Kadai Paneer', 'Kadai paneer', 230, 'Main Course', true),
    (v_cafe_id, 'Paneer Lababdar', 'Paneer lababdar', 220, 'Main Course', true),
    (v_cafe_id, 'Mashroom Masala', 'Mushroom masala', 260, 'Main Course', true),
    (v_cafe_id, 'Paneer Butter Masala', 'Paneer butter masala', 230, 'Main Course', true),
    (v_cafe_id, 'Chana Masala', 'Chana masala', 200, 'Main Course', true),
    (v_cafe_id, 'Malai Kofta', 'Malai kofta', 280, 'Main Course', true),
    (v_cafe_id, 'Shahi Paneer', 'Shahi paneer', 240, 'Main Course', true),
    (v_cafe_id, 'Pindi Chhole', 'Pindi chhole', 200, 'Main Course', true),
    (v_cafe_id, 'Chhole Masala', 'Chhole masala', 320, 'Main Course', true),
    (v_cafe_id, 'Rajma Masala', 'Rajma masala', 270, 'Main Course', true),
    (v_cafe_id, 'Kaju Kari', 'Kaju curry', 210, 'Main Course', true);
  
  -- COMBO RICE Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Rajma Chaval Rice Box Meal', 'Rajma chaval rice box meal', 160, 'COMBO RICE', true),
    (v_cafe_id, 'Veg Biryani', 'Vegetable biryani', 160, 'COMBO RICE', true),
    (v_cafe_id, 'Soya Aloo Biryani', 'Soya aloo biryani', 180, 'COMBO RICE', true),
    (v_cafe_id, 'Veg Paneer Biryani', 'Vegetable paneer biryani', 100, 'COMBO RICE', true),
    (v_cafe_id, 'Plain Rice', 'Plain rice', 100, 'COMBO RICE', true),
    (v_cafe_id, 'Jeera Rice', 'Jeera rice', 120, 'COMBO RICE', true);
  
  -- COMBO Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Dal Tadka Combo', 'Dal Tadka Rice / Tandoori Roti (2) Salad & Chhach', 175, 'COMBO', true),
    (v_cafe_id, 'Mix Veg Combo (Rice)', 'Mix Veg Rice / Tandoori Roti (2) Salad & Chhach', 180, 'COMBO', true),
    (v_cafe_id, 'Mix Veg Combo (Paratha)', 'Mix Veg Lachha Paratha (2) / Butter Naan Salad & Chhach', 260, 'COMBO', true),
    (v_cafe_id, 'Paneer Masala Combo (Naan)', 'Paneer Masala Butter Naan (2) / Lachha Paratha (2) Salad & Chhach', 229, 'COMBO', true),
    (v_cafe_id, 'Dal Makhani Combo (Rice)', 'Dal Makhani Rice / Tandoori Roti (2) Salad & Chhach', 160, 'COMBO', true),
    (v_cafe_id, 'Paneer Masala Combo (Rice)', 'Paneer Butter Masala Rice / Tandoori Roti (2) Salad & Chhach', 199, 'COMBO', true),
    (v_cafe_id, 'Dal Makhani Combo (Paratha)', 'Dal Makhani Lachha Paratha (2) / Butter Naan (2) Salad & Chhach', 199, 'COMBO', true),
    (v_cafe_id, 'Pindi Chhole Combo (Paratha)', 'Pindi Chhole Paneer Butter Masala / Lachha Paratha (2) Salad & Chhach', 229, 'COMBO', true),
    (v_cafe_id, 'Pindi Chhole Combo (Naan)', 'Pindi Chhole Paneer Butter Masala / Lachha Paratha (2) Butter Naan (2) Salad & Chhach', 280, 'COMBO', true),
    (v_cafe_id, 'Pindi Chhole Combo (Kulcha)', 'Pindi Chhole Amritsari Kulcha / Chur Chur Naan Salad & Chhach', 229, 'COMBO', true);
  
  -- CHAAP Section (Half/Full pricing - creating separate items)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Tandoori Chaap (Half)', 'Tandoori chaap half portion', 170, 'CHAAP', true),
    (v_cafe_id, 'Tandoori Chaap (Full)', 'Tandoori chaap full portion', 230, 'CHAAP', true),
    (v_cafe_id, 'Aachari Chaap (Half)', 'Aachari chaap half portion', 170, 'CHAAP', true),
    (v_cafe_id, 'Aachari Chaap (Full)', 'Aachari chaap full portion', 230, 'CHAAP', true),
    (v_cafe_id, 'Pudeena Chaap (Half)', 'Pudeena chaap half portion', 180, 'CHAAP', true),
    (v_cafe_id, 'Pudeena Chaap (Full)', 'Pudeena chaap full portion', 240, 'CHAAP', true),
    (v_cafe_id, 'Malai Chaap (Half)', 'Malai chaap half portion', 170, 'CHAAP', true),
    (v_cafe_id, 'Malai Chaap (Full)', 'Malai chaap full portion', 230, 'CHAAP', true),
    (v_cafe_id, 'Paneer Malai Tikka', 'Paneer malai tikka', 260, 'CHAAP', true),
    (v_cafe_id, 'Paneer Tikka', 'Paneer tikka', 220, 'CHAAP', true);
  
  -- CHAAP COMBO Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Afgani Chaap Combo', 'Afgani Chaap (2 rumani roti butter & salad)', 210, 'CHAAP COMBO', true),
    (v_cafe_id, 'Malai Chaap Combo', 'Malai Chaap (2 rumani roti & salad)', 230, 'CHAAP COMBO', true);
  
  -- CHAAP IN GARVY Section (Half/Full pricing)
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Tawa Chaap (Half)', 'Tawa chaap half portion', 220, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Tawa Chaap (Full)', 'Tawa chaap full portion', 350, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Handi Chaap (Half)', 'Handi chaap half portion', 250, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Handi Chaap (Full)', 'Handi chaap full portion', 380, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Keema Chaap', 'Keema chaap', 230, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Punjabi Tadka Special Chaap (Half)', 'Punjabi Tadka special chaap half portion', 250, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Punjabi Tadka Special Chaap (Full)', 'Punjabi Tadka special chaap full portion', 390, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Kadai Chaap (Half)', 'Kadai chaap half portion', 230, 'CHAAP IN GARVY', true),
    (v_cafe_id, 'Kadai Chaap (Full)', 'Kadai chaap full portion', 360, 'CHAAP IN GARVY', true);
  
  -- TANDOORI MOMOS Section
  INSERT INTO public.menu_items (cafe_id, name, description, price, category, is_available)
  VALUES
    (v_cafe_id, 'Malai Momos', 'Malai momos', 220, 'TANDOORI MOMOS', true),
    (v_cafe_id, 'Afgani Momos', 'Afgani momos', 230, 'TANDOORI MOMOS', true),
    (v_cafe_id, 'Aachari Momos', 'Aachari momos', 220, 'TANDOORI MOMOS', true),
    (v_cafe_id, 'Cheese Masala Momos', 'Cheese masala momos', 260, 'TANDOORI MOMOS', true);
  
  RAISE NOTICE 'Successfully inserted all new menu items for Punjabi Tadka';
  RAISE NOTICE 'Total items inserted: %', (SELECT COUNT(*) FROM public.menu_items WHERE cafe_id = v_cafe_id);
  
END $$;

-- Verification: Show all menu items for Punjabi Tadka
SELECT 
  category,
  name,
  price,
  is_available
FROM public.menu_items
WHERE cafe_id = (SELECT id FROM public.cafes WHERE LOWER(name) LIKE '%punjabi%tadka%' LIMIT 1)
ORDER BY category, name;
