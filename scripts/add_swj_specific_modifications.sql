-- =====================================================
-- 🎉 ADD SWJ-SPECIFIC MODIFICATIONS TO MENU ITEMS
-- =====================================================
-- This script adds columns to allow SWJ-specific modifications:
-- 1. available_for_swj - Control which items appear on SWJ page
-- 2. swj_name - Custom name for SWJ (if null, uses regular name)
-- 3. swj_description - Custom description for SWJ (if null, uses regular description)
-- =====================================================

DO $$
BEGIN
    -- Add available_for_swj column (default true - all items available for SWJ by default)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'available_for_swj'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN available_for_swj BOOLEAN NOT NULL DEFAULT true;
        
        -- Set all existing items to be available for SWJ
        UPDATE public.menu_items
        SET available_for_swj = true;
        
        COMMENT ON COLUMN public.menu_items.available_for_swj IS 
        'Whether this item is available on the SWJ (Startup Weekend Jaipur) event page. Default: true.';
    END IF;

    -- Add swj_name column (nullable - if null, uses regular name)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'swj_name'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN swj_name TEXT NULL;
        
        COMMENT ON COLUMN public.menu_items.swj_name IS 
        'Custom name for this item on SWJ page. If NULL, uses regular name.';
    END IF;

    -- Add swj_description column (nullable - if null, uses regular description)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'swj_description'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN swj_description TEXT NULL;
        
        COMMENT ON COLUMN public.menu_items.swj_description IS 
        'Custom description for this item on SWJ page. If NULL, uses regular description.';
    END IF;

    -- Create index for faster filtering
    CREATE INDEX IF NOT EXISTS idx_menu_items_available_for_swj 
    ON public.menu_items(cafe_id, available_for_swj) 
    WHERE available_for_swj = true;
END $$;

SELECT '✅ SWJ-specific modification columns added to menu_items table!' as status;

