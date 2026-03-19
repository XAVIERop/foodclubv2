-- Fix All Remaining Cafe Images
-- Updates the 1 cafe with non-ImageKit URL and adds ImageKit URLs to 7 cafes without images

-- 1. Update Dialog (has Unsplash URL, needs ImageKit URL)
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/dialog_card.jpg',
    updated_at = NOW()
WHERE name = 'Dialog' 
  AND image_url NOT LIKE '%ik.imagekit.io%';

-- 2. Add ImageKit URLs for cafes without images

-- Italian Oven
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/italianoven_logo.png',
    updated_at = NOW()
WHERE (name = 'ITALIAN OVEN' OR LOWER(name) LIKE '%italian oven%')
  AND image_url IS NULL;

-- Momos Cart (use chatkara logo as fallback, or upload specific image)
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/chatkara_logo.jpg',
    updated_at = NOW()
WHERE (name = 'Momos Cart' OR LOWER(name) LIKE '%momos%cart%')
  AND image_url IS NULL;

-- Pizza Bakers
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/pizz.png',
    updated_at = NOW()
WHERE (name = 'Pizza Bakers' OR LOWER(name) LIKE '%pizza%bakers%')
  AND image_url IS NULL;

-- Soya Chaap Corner
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/soyachaap_logo.png',
    updated_at = NOW()
WHERE (name = 'Soya Chaap Corner' OR LOWER(name) LIKE '%soya%chaap%')
  AND image_url IS NULL;

-- The Crazy Chef
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/crazychef_logo.png',
    updated_at = NOW()
WHERE (name = 'The Crazy Chef' OR LOWER(name) LIKE '%crazy%chef%')
  AND image_url IS NULL;

-- ZAIKA
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/zaika_logo.png',
    updated_at = NOW()
WHERE (name = 'ZAIKA' OR LOWER(name) LIKE '%zaika%')
  AND image_url IS NULL;

-- ZERO DEGREE CAFE
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/zerodegreecafe_logo.jpg',
    updated_at = NOW()
WHERE (name = 'ZERO DEGREE CAFE' OR LOWER(name) LIKE '%zero%degree%')
  AND image_url IS NULL;

-- Verify all updates
SELECT 
    name,
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN '✅ ImageKit'
        WHEN image_url IS NOT NULL THEN '⚠️ Other URL'
        ELSE '❌ No Image'
    END as status,
    image_url
FROM cafes
ORDER BY 
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN 1
        WHEN image_url IS NOT NULL THEN 2
        ELSE 3
    END,
    name;

-- Final summary
SELECT 
    COUNT(*) FILTER (WHERE image_url LIKE '%ik.imagekit.io%') as imagekit_count,
    COUNT(*) FILTER (WHERE image_url IS NOT NULL AND image_url NOT LIKE '%ik.imagekit.io%') as other_url_count,
    COUNT(*) FILTER (WHERE image_url IS NULL) as no_image_count,
    COUNT(*) as total_cafes,
    CASE 
        WHEN COUNT(*) FILTER (WHERE image_url LIKE '%ik.imagekit.io%') = COUNT(*) THEN '✅ All cafes have ImageKit URLs!'
        ELSE '⚠️ Some cafes still need ImageKit URLs'
    END as completion_status
FROM cafes;



