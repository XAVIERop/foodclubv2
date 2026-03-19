-- Add display_order column to menu_items table
-- This enables drag & drop reordering in the Menu Organizer

-- Check if column already exists, if not add it
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'menu_items' 
        AND column_name = 'display_order'
        AND table_schema = 'public'
    ) THEN
        -- Add display_order column with default value
        ALTER TABLE public.menu_items 
        ADD COLUMN display_order INTEGER DEFAULT 0;
        
        -- Create index for better query performance
        CREATE INDEX IF NOT EXISTS idx_menu_items_display_order 
        ON public.menu_items(cafe_id, category, display_order);
        
        -- Initialize display_order based on current order (by name)
        UPDATE public.menu_items mi
        SET display_order = sub.row_num - 1
        FROM (
            SELECT 
                id,
                ROW_NUMBER() OVER (
                    PARTITION BY cafe_id, category 
                    ORDER BY name
                ) as row_num
            FROM public.menu_items
        ) sub
        WHERE mi.id = sub.id;
        
        RAISE NOTICE '✅ Added display_order column and initialized values';
    ELSE
        RAISE NOTICE '⚠️ display_order column already exists';
    END IF;
END $$;

-- Verify the column was added
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'menu_items' 
AND column_name = 'display_order'
AND table_schema = 'public';

-- Show sample data with display_order
SELECT 
    cafe_id,
    category,
    name,
    display_order
FROM public.menu_items
ORDER BY cafe_id, category, display_order, name
LIMIT 20;



