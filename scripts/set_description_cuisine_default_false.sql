-- Set show_description and show_cuisine_type to false by default for all cafes
-- These fields should be off by default and only visible on desktop when enabled

-- Update all cafes to set show_description and show_cuisine_type to false
UPDATE public.cafes
SET 
    show_description = false,
    show_cuisine_type = false,
    updated_at = now()
WHERE 
    show_description IS NULL 
    OR show_description = true
    OR show_cuisine_type IS NULL
    OR show_cuisine_type = true;

-- Verify the update
SELECT 
    id,
    name,
    show_description,
    show_cuisine_type,
    updated_at
FROM public.cafes
ORDER BY name
LIMIT 10;

SELECT '✅ All cafes have been updated: show_description = false, show_cuisine_type = false' as status;



