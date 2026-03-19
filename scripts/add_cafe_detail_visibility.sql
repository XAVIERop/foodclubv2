-- Add visibility columns for cafe detail card fields
-- This allows cafe owners to control what information is displayed on their cafe detail card

DO $$
BEGIN
    -- Add visibility columns for each field that can be shown/hidden
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_name'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_name BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_rating'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_rating BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_phone'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_phone BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_location'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_location BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_description'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_description BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_image'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_image BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'cafes'
        AND column_name = 'show_cuisine_type'
    ) THEN
        ALTER TABLE public.cafes
        ADD COLUMN show_cuisine_type BOOLEAN DEFAULT true;
    END IF;

    -- Set all existing cafes to show all fields by default
    UPDATE public.cafes
    SET 
        show_name = COALESCE(show_name, true),
        show_rating = COALESCE(show_rating, true),
        show_phone = COALESCE(show_phone, true),
        show_location = COALESCE(show_location, true),
        show_description = COALESCE(show_description, true),
        show_image = COALESCE(show_image, true),
        show_cuisine_type = COALESCE(show_cuisine_type, true);
END $$;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'cafes' 
AND column_name LIKE 'show_%'
ORDER BY ordinal_position;



