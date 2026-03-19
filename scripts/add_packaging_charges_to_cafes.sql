-- Add packaging_charges column to cafes table
-- This allows cafes to set packaging charges that will be displayed in the cart

DO $$
BEGIN
    -- Add packaging_charges column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cafes' AND column_name = 'packaging_charges'
    ) THEN
        ALTER TABLE public.cafes 
        ADD COLUMN packaging_charges DECIMAL(10,2) DEFAULT 0;
        
        -- Set all existing cafes to 0 packaging charges by default
        UPDATE public.cafes
        SET packaging_charges = 0
        WHERE packaging_charges IS NULL;
    END IF;
END $$;

-- Verify the column was added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'cafes' 
AND column_name IN ('delivery_fee', 'packaging_charges', 'minimum_order')
ORDER BY ordinal_position;



