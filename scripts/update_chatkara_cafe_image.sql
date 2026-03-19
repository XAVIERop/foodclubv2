-- =====================================================
-- 🖼️ UPDATE CHATKARA CAFE IMAGE
-- =====================================================
-- This script updates the image_url for Chatkara cafe
-- to use the new ImageKit SVG URL
-- =====================================================

-- Update Chatkara cafe image
UPDATE public.cafes
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Cafe/Chatkara/chatkara.svg',
  updated_at = now()
WHERE 
  LOWER(name) LIKE '%chatkara%'
  OR LOWER(name) = 'chatkara'
  OR slug = 'chatkara';

-- Verify the update
SELECT 
  id,
  name,
  slug,
  image_url,
  updated_at
FROM public.cafes
WHERE 
  LOWER(name) LIKE '%chatkara%'
  OR LOWER(name) = 'chatkara'
  OR slug = 'chatkara';

SELECT '✅ Chatkara cafe image updated successfully!' as status;

