-- Script to update category image URLs after uploading to Supabase Storage
-- Project Reference: kblazvxfducwviyyiwde

-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;



-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;


-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;



-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;


-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;



-- Update all category image URLs at once
UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/pizza.svg'
WHERE name = 'Pizza';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/NorthIndian.svg'
WHERE name = 'North Indian';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chinese.svg'
WHERE name = 'Chinese';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Desserts';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/chaap.svg'
WHERE name = 'Chaap';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/multicuisine.svg'
WHERE name = 'Multi-Cuisine';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/waffles.svg'
WHERE name = 'Waffles';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/deserts.svg'
WHERE name = 'Ice Cream';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/coffee.svg'
WHERE name = 'Beverages';

UPDATE public.cuisine_categories 
SET image_url = 'https://kblazvxfducwviyyiwde.supabase.co/storage/v1/object/public/cuisine-categories/QuickBites.svg'
WHERE name = 'Fast Food';

-- Verify the updates
SELECT name, display_name, image_url, is_active, display_order 
FROM public.cuisine_categories 
ORDER BY display_order;
