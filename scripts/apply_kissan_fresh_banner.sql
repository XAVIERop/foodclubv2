-- =====================================================
-- APPLY KISSAN FRESH BANNER IMAGE
-- =====================================================
-- This script applies the banner image for Kissan Fresh cafe
-- Banner URL: https://ik.imagekit.io/foodclub/Kissan%20Fresh/2147968680.jpg?updatedAt=1770116338256
-- =====================================================

-- Update Kissan Fresh cafe banner image
UPDATE public.cafes 
SET 
    image_url = 'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2147968680.jpg?updatedAt=1770116338256',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

-- Verify the update
SELECT 
    id,
    name,
    slug,
    image_url,
    updated_at,
    CASE 
        WHEN image_url LIKE '%2147968680.jpg%' THEN '✅ Banner Image Set'
        WHEN image_url IS NOT NULL THEN '⚠️ Different Image'
        ELSE '❌ No Image'
    END as image_status
FROM public.cafes 
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

