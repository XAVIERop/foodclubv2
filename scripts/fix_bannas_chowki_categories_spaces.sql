-- Fix Banna's Chowki Menu Categories - Add Spaces
-- This script converts PascalCase category names to PascalCase with spaces

DO $$
DECLARE
    cafe_id_var UUID;
    updated_count INTEGER;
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
    
    -- Update categories to PascalCase with spaces
    -- BasmatiRicePulao -> Basmati Rice & Pulao
    UPDATE menu_items 
    SET category = 'Basmati Rice & Pulao', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'BasmatiRicePulao';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated BasmatiRicePulao: % items', updated_count;
    
    -- Beverages -> Beverages (already correct, but update anyway)
    UPDATE menu_items 
    SET category = 'Beverages', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'Beverages';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated Beverages: % items', updated_count;
    
    -- CafeGrill -> Café Grill
    UPDATE menu_items 
    SET category = 'Café Grill', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'CafeGrill';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated CafeGrill: % items', updated_count;
    
    -- ChaapENawabi -> Chaap E Nawabi
    UPDATE menu_items 
    SET category = 'Chaap E Nawabi', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ChaapENawabi';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ChaapENawabi: % items', updated_count;
    
    -- ChickenStarters -> Chicken Starters
    UPDATE menu_items 
    SET category = 'Chicken Starters', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ChickenStarters';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ChickenStarters: % items', updated_count;
    
    -- DesiFrySnacks -> Desi Fry & Snacks
    UPDATE menu_items 
    SET category = 'Desi Fry & Snacks', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'DesiFrySnacks';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated DesiFrySnacks: % items', updated_count;
    
    -- EggSoups -> Egg & Soups
    UPDATE menu_items 
    SET category = 'Egg & Soups', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'EggSoups';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated EggSoups: % items', updated_count;
    
    -- IndoChineseVegStarters -> Indo Chinese Veg Starters
    UPDATE menu_items 
    SET category = 'Indo Chinese Veg Starters', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'IndoChineseVegStarters';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated IndoChineseVegStarters: % items', updated_count;
    
    -- ItalianPastaBar -> Italian Pasta Bar
    UPDATE menu_items 
    SET category = 'Italian Pasta Bar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ItalianPastaBar';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ItalianPastaBar: % items', updated_count;
    
    -- Momos -> Momos (already correct)
    UPDATE menu_items 
    SET category = 'Momos', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'Momos';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated Momos: % items', updated_count;
    
    -- MurgEKhaasChickenCurries -> Murg E Khaas (Chicken Curries)
    UPDATE menu_items 
    SET category = 'Murg E Khaas (Chicken Curries)', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'MurgEKhaasChickenCurries';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated MurgEKhaasChickenCurries: % items', updated_count;
    
    -- MuttonDarbar -> Mutton Darbar
    UPDATE menu_items 
    SET category = 'Mutton Darbar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'MuttonDarbar';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated MuttonDarbar: % items', updated_count;
    
    -- OrientalWokNoodles -> Oriental Wok & Noodles
    UPDATE menu_items 
    SET category = 'Oriental Wok & Noodles', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'OrientalWokNoodles';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated OrientalWokNoodles: % items', updated_count;
    
    -- PaneerEDarbar -> Paneer E Darbar
    UPDATE menu_items 
    SET category = 'Paneer E Darbar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'PaneerEDarbar';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated PaneerEDarbar: % items', updated_count;
    
    -- RaitaSalads -> Raita & Salads
    UPDATE menu_items 
    SET category = 'Raita & Salads', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'RaitaSalads';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated RaitaSalads: % items', updated_count;
    
    -- RoyalComboMeals -> Royal Combo Meals
    UPDATE menu_items 
    SET category = 'Royal Combo Meals', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'RoyalComboMeals';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated RoyalComboMeals: % items', updated_count;
    
    -- SoyaChaapJunction -> Soya Chaap Junction
    UPDATE menu_items 
    SET category = 'Soya Chaap Junction', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'SoyaChaapJunction';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated SoyaChaapJunction: % items', updated_count;
    
    -- TandoorEKhaasNonVeg -> Tandoor E Khaas (Non Veg)
    UPDATE menu_items 
    SET category = 'Tandoor E Khaas (Non Veg)', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TandoorEKhaasNonVeg';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TandoorEKhaasNonVeg: % items', updated_count;
    
    -- TandoorEKhaasVeg -> Tandoor E Khaas (Veg)
    UPDATE menu_items 
    SET category = 'Tandoor E Khaas (Veg)', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TandoorEKhaasVeg';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TandoorEKhaasVeg: % items', updated_count;
    
    -- TandoorKiRotiYaan -> Tandoor Ki Roti Yaan
    UPDATE menu_items 
    SET category = 'Tandoor Ki Roti Yaan', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TandoorKiRotiYaan';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TandoorKiRotiYaan: % items', updated_count;
    
    -- Show summary
    RAISE NOTICE '';
    RAISE NOTICE '✅ Category update completed!';
    RAISE NOTICE 'All categories have been converted to PascalCase with spaces.';
    
END $$;




