-- Add columns for table ordering support
-- This allows items to have separate availability and pricing for table orders vs normal orders

DO $$
BEGIN
    -- Add available_for_normal_order column (default true for backward compatibility)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'available_for_normal_order'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN available_for_normal_order BOOLEAN NOT NULL DEFAULT true;
        
        -- Set all existing items to be available for normal orders
        UPDATE public.menu_items
        SET available_for_normal_order = true;
    END IF;

    -- Add available_for_table_order column (default true for backward compatibility)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'available_for_table_order'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN available_for_table_order BOOLEAN NOT NULL DEFAULT true;
        
        -- Set all existing items to be available for table orders (same as normal orders)
        UPDATE public.menu_items
        SET available_for_table_order = true;
    END IF;

    -- Add table_order_price column (nullable - if null, uses regular price)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'menu_items'
        AND column_name = 'table_order_price'
    ) THEN
        ALTER TABLE public.menu_items
        ADD COLUMN table_order_price DECIMAL(8,2) NULL;
        
        -- No default value needed - null means use regular price
    END IF;

    -- Add indexes for better query performance
    CREATE INDEX IF NOT EXISTS idx_menu_items_available_for_normal_order 
    ON public.menu_items(cafe_id, available_for_normal_order) 
    WHERE available_for_normal_order = true;

    CREATE INDEX IF NOT EXISTS idx_menu_items_available_for_table_order 
    ON public.menu_items(cafe_id, available_for_table_order) 
    WHERE available_for_table_order = true;
END $$;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'menu_items' 
AND column_name IN ('available_for_normal_order', 'available_for_table_order', 'table_order_price')
ORDER BY ordinal_position;

