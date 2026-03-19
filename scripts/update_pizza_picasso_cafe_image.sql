-- =====================================================
-- 🖼️ UPDATE PIZZA PICASSO CAFE IMAGE
-- =====================================================
-- This script updates the image_url for Pizza Picasso cafe
-- to use the new ImageKit SVG URL
-- =====================================================

-- Update Pizza Picasso cafe image
UPDATE public.cafes
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Cafe/Pizza%20Picasso/pizza%20picasso.svg',
  updated_at = now()
WHERE 
  LOWER(name) LIKE '%pizza%picasso%'
  OR LOWER(name) = 'pizza picasso'
  OR slug = 'pizza-picasso'
  OR slug = 'pizzapicasso';

-- Verify the update
SELECT 
  id,
  name,
  slug,
  image_url,
  updated_at
FROM public.cafes
WHERE 
  LOWER(name) LIKE '%pizza%picasso%'
  OR LOWER(name) = 'pizza picasso'
  OR slug = 'pizza-picasso'
  OR slug = 'pizzapicasso';

SELECT '✅ Pizza Picasso cafe image updated successfully!' as status;

