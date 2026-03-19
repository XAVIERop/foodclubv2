-- =====================================================
-- Update Pizza Picasso Cafe Image URL
-- =====================================================
-- This script updates the Pizza Picasso cafe's image URL
-- to use the ImageKit SVG logo

UPDATE public.cafes
SET image_url = 'https://ik.imagekit.io/foodclub/Cafe/Pizza%20Picasso/pizza%20picasso.svg?updatedAt=1769508020344'
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(name) = 'pizza picasso'
   OR slug = 'pizza-picasso';

-- Verify the update
SELECT 
    id,
    name,
    slug,
    image_url,
    updated_at
FROM public.cafes
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(name) = 'pizza picasso'
   OR slug = 'pizza-picasso';

-- Update Pizza Picasso Cafe Image URL
-- =====================================================
-- This script updates the Pizza Picasso cafe's image URL
-- to use the ImageKit SVG logo

UPDATE public.cafes
SET image_url = 'https://ik.imagekit.io/foodclub/Cafe/Pizza%20Picasso/pizza%20picasso.svg?updatedAt=1769508020344'
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(name) = 'pizza picasso'
   OR slug = 'pizza-picasso';

-- Verify the update
SELECT 
    id,
    name,
    slug,
    image_url,
    updated_at
FROM public.cafes
WHERE LOWER(name) LIKE '%pizza picasso%'
   OR LOWER(name) = 'pizza picasso'
   OR slug = 'pizza-picasso';











