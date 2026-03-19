-- =====================================================
-- UPDATE BLACK PEARL CAFE IMAGE
-- =====================================================
-- This script updates only the image URL for Black Pearl Cafe
-- =====================================================

UPDATE public.cafes
SET 
    image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cafe-images/cafe-images/Screenshot%202026-01-17%20at%205.36.52%20PM.png',
    updated_at = NOW()
WHERE slug = 'blackpearlcafe' 
   OR LOWER(name) LIKE '%black%pearl%';

-- Verify the update
SELECT 
    id,
    name,
    slug,
    image_url,
    updated_at
FROM public.cafes 
WHERE slug = 'blackpearlcafe' 
   OR LOWER(name) LIKE '%black%pearl%';

