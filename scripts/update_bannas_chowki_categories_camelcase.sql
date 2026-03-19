-- Update Banna's Chowki Menu Categories to PascalCase with Spaces
-- This script converts all category names from UPPERCASE to PascalCase with spaces between words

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
    
    -- Update categories to PascalCase
    -- TANDOOR-E-KHAAS (VEG) -> TandoorEKhaasVeg
    UPDATE menu_items 
    SET category = 'TandoorEKhaasVeg', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TANDOOR-E-KHAAS (VEG)';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TANDOOR-E-KHAAS (VEG): % items', updated_count;
    
    -- INDO-CHINESE VEG STARTERS -> IndoChineseVegStarters
    UPDATE menu_items 
    SET category = 'IndoChineseVegStarters', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'INDO-CHINESE VEG STARTERS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated INDO-CHINESE VEG STARTERS: % items', updated_count;
    
    -- TANDOOR-E-KHAAS (NON-VEG) -> TandoorEKhaasNonVeg
    UPDATE menu_items 
    SET category = 'TandoorEKhaasNonVeg', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TANDOOR-E-KHAAS (NON-VEG)';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TANDOOR-E-KHAAS (NON-VEG): % items', updated_count;
    
    -- SOYA CHAAP JUNCTION -> SoyaChaapJunction
    UPDATE menu_items 
    SET category = 'SoyaChaapJunction', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'SOYA CHAAP JUNCTION';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated SOYA CHAAP JUNCTION: % items', updated_count;
    
    -- PANEER-E-DARBAR -> PaneerEDarbar
    UPDATE menu_items 
    SET category = 'PaneerEDarbar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'PANEER-E-DARBAR';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated PANEER-E-DARBAR: % items', updated_count;
    
    -- CHAAP-E-NAWABI -> ChaapENawabi
    UPDATE menu_items 
    SET category = 'ChaapENawabi', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'CHAAP-E-NAWABI';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated CHAAP-E-NAWABI: % items', updated_count;
    
    -- BASMATI RICE & PULAO -> BasmatiRicePulao
    UPDATE menu_items 
    SET category = 'BasmatiRicePulao', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'BASMATI RICE & PULAO';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated BASMATI RICE & PULAO: % items', updated_count;
    
    -- RAITA & SALADS -> RaitaSalads
    UPDATE menu_items 
    SET category = 'RaitaSalads', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'RAITA & SALADS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated RAITA & SALADS: % items', updated_count;
    
    -- Beverages -> Beverages (already PascalCase)
    UPDATE menu_items 
    SET category = 'Beverages', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'Beverages';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated Beverages: % items', updated_count;
    
    -- ORIENTAL WOK & NOODLES -> OrientalWokNoodles
    UPDATE menu_items 
    SET category = 'OrientalWokNoodles', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ORIENTAL WOK & NOODLES';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ORIENTAL WOK & NOODLES: % items', updated_count;
    
    -- ITALIAN PASTA BAR -> ItalianPastaBar
    UPDATE menu_items 
    SET category = 'ItalianPastaBar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ITALIAN PASTA BAR';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ITALIAN PASTA BAR: % items', updated_count;
    
    -- CAFÉ GRILL -> CafeGrill
    UPDATE menu_items 
    SET category = 'CafeGrill', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'CAFÉ GRILL';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated CAFÉ GRILL: % items', updated_count;
    
    -- DESI FRY & SNACKS -> DesiFrySnacks
    UPDATE menu_items 
    SET category = 'DesiFrySnacks', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'DESI FRY & SNACKS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated DESI FRY & SNACKS: % items', updated_count;
    
    -- Momos -> Momos (already PascalCase)
    UPDATE menu_items 
    SET category = 'Momos', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'Momos';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated Momos: % items', updated_count;
    
    -- ROYAL COMBO MEALS -> RoyalComboMeals
    UPDATE menu_items 
    SET category = 'RoyalComboMeals', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'ROYAL COMBO MEALS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated ROYAL COMBO MEALS: % items', updated_count;
    
    -- EGG & SOUPS -> EggSoups
    UPDATE menu_items 
    SET category = 'EggSoups', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'EGG & SOUPS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated EGG & SOUPS: % items', updated_count;
    
    -- CHICKEN STARTERS -> ChickenStarters
    UPDATE menu_items 
    SET category = 'ChickenStarters', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'CHICKEN STARTERS';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated CHICKEN STARTERS: % items', updated_count;
    
    -- TANDOOR KI ROTIYAAN -> TandoorKiRotiYaan
    UPDATE menu_items 
    SET category = 'TandoorKiRotiYaan', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'TANDOOR KI ROTIYAAN';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated TANDOOR KI ROTIYAAN: % items', updated_count;
    
    -- MURG-E-KHAAS (CHICKEN CURRIES) -> MurgEKhaasChickenCurries
    UPDATE menu_items 
    SET category = 'MurgEKhaasChickenCurries', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'MURG-E-KHAAS (CHICKEN CURRIES)';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated MURG-E-KHAAS (CHICKEN CURRIES): % items', updated_count;
    
    -- MUTTON DARBAR -> MuttonDarbar
    UPDATE menu_items 
    SET category = 'MuttonDarbar', updated_at = NOW()
    WHERE cafe_id = cafe_id_var AND category = 'MUTTON DARBAR';
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated MUTTON DARBAR: % items', updated_count;
    
    -- Show summary
    RAISE NOTICE '';
    RAISE NOTICE '✅ Category update completed!';
    RAISE NOTICE 'All categories have been converted to PascalCase.';
    
END $$;

