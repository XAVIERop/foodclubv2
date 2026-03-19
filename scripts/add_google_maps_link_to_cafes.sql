-- Add google_maps_link column to cafes table
-- This allows cafes to provide a direct Google Maps link in addition to text location

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'google_maps_link'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN google_maps_link TEXT;
    END IF;
END $$;

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'cafes' 
AND column_name = 'google_maps_link';



