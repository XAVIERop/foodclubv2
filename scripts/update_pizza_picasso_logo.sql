-- Update Pizza Picasso logo/image URL
-- This script updates the image_url for Pizza Picasso cafe

UPDATE public.cafes
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Cafe/Pizza%20Picasso/pizza%20picasso.svg?updatedAt=1769508020344',
  updated_at = NOW()
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(slug) = 'pizzapicasso'
   OR LOWER(slug) = 'pizza-picasso';

-- Verify the update
SELECT 
  id,
  name,
  slug,
  image_url,
  updated_at
FROM public.cafes
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(slug) = 'pizzapicasso'
   OR LOWER(slug) = 'pizza-picasso';

-- Show success message
SELECT '✅ Pizza Picasso logo updated successfully!' as status;









