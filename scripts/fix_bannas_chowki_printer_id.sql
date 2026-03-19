-- =====================================================
-- Fix Banna's Chowki Printer ID
-- =====================================================
-- This script updates Banna's Chowki to use the correct printer ID: 75131716
-- and removes any old printer configurations

DO $$
DECLARE
    v_cafe_id UUID;
    v_old_printer_id INTEGER := 74916694; -- Old printer ID
    v_new_printer_id INTEGER := 75131716; -- New printer ID
BEGIN
    -- Find Banna's Chowki cafe
    SELECT id INTO v_cafe_id
    FROM public.cafes
    WHERE LOWER(name) LIKE '%banna%chowki%'
       OR LOWER(name) LIKE '%bannas%chowki%'
       OR slug = 'bannas-chowki'
    LIMIT 1;

    IF v_cafe_id IS NULL THEN
        RAISE EXCEPTION 'Banna''s Chowki cafe not found';
    END IF;

    -- Delete ALL existing printer configs for this cafe (including old ones)
    DELETE FROM public.cafe_printer_configs
    WHERE cafe_id = v_cafe_id;

    RAISE NOTICE 'Deleted all existing printer configs for Banna''s Chowki';

    -- Insert new printer configuration with correct ID
    INSERT INTO public.cafe_printer_configs (
        cafe_id,
        printer_name,
        printer_type,
        connection_type,
        printnode_printer_id,
        is_active,
        is_default,
        paper_width,
        print_density,
        auto_cut
    ) VALUES (
        v_cafe_id,
        'VEG',
        'custom',
        'browser',
        v_new_printer_id, -- 75131716
        true,
        true,
        80,  -- 80mm paper width
        8,   -- Print density
        true -- Auto cut
    );

    RAISE NOTICE 'Created new printer configuration for Banna''s Chowki (Cafe ID: %, Printer: VEG, ID: %)', v_cafe_id, v_new_printer_id;
    
    -- Verify no old printer ID exists
    IF EXISTS (
        SELECT 1 FROM public.cafe_printer_configs 
        WHERE cafe_id = v_cafe_id AND printnode_printer_id = v_old_printer_id
    ) THEN
        RAISE WARNING 'Old printer ID % still exists!', v_old_printer_id;
    ELSE
        RAISE NOTICE 'Verified: Old printer ID % has been removed', v_old_printer_id;
    END IF;
END $$;

-- Verify the configuration
SELECT 
    c.name AS cafe_name,
    cpc.printer_name,
    cpc.printnode_printer_id,
    cpc.is_active,
    cpc.is_default,
    cpc.updated_at
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON c.id = cpc.cafe_id
WHERE LOWER(c.name) LIKE '%banna%chowki%'
   OR LOWER(c.name) LIKE '%bannas%chowki%'
   OR c.slug = 'bannas-chowki';

-- Also check if there are any other configs with the old printer ID
SELECT 
    c.name AS cafe_name,
    cpc.printer_name,
    cpc.printnode_printer_id,
    cpc.is_active
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON c.id = cpc.cafe_id
WHERE cpc.printnode_printer_id = 74916694;











