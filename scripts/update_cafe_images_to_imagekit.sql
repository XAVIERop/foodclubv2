-- Update Cafe Images to ImageKit URLs
-- Run this after uploading images to ImageKit
-- This updates the cafes.image_url field with ImageKit URLs

-- Note: Update these URLs with your actual ImageKit URLs after upload
-- Format: https://ik.imagekit.io/foodclub/[path]

-- Example updates (replace with actual ImageKit URLs from your upload)
-- You can get the URLs from ImageKit Dashboard after upload

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/chatkara_card.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%chatkara%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/cookhouse_card.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%cook house%' OR LOWER(name) LIKE '%cookhouse%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/dialog_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%dialog%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/minimeals_cardhome.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%mini meals%' OR LOWER(name) LIKE '%minimeals%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/munchbox_card.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%munch box%' OR LOWER(name) LIKE '%munchbox%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/punjabitadka_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%punjabi tadka%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/tasteofindia_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%taste of india%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/havmor_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%havmor%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/stardom_card.webp',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%stardom%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/foodcourt_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%food court%' OR LOWER(name) LIKE '%foodcourt%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/china_card.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%china town%' OR LOWER(name) LIKE '%chinatown%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/teatradition_card.jpeg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%tea tradition%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/letsgolive_card.jpg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%let%go live%' OR LOWER(name) LIKE '%letsgolive%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/wafflefitnfresh_card.jpeg',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%waffle fit%' AND image_url IS NULL;

UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/thewaffleco.png',
    updated_at = NOW()
WHERE LOWER(name) LIKE '%waffle co%' AND image_url IS NULL;

-- Show updated cafes
SELECT 
    name,
    image_url,
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN '✅ ImageKit'
        WHEN image_url IS NOT NULL THEN '⚠️ Other URL'
        ELSE '❌ No Image'
    END as status
FROM cafes
ORDER BY name;

-- Summary
SELECT 
    COUNT(*) FILTER (WHERE image_url LIKE '%ik.imagekit.io%') as imagekit_count,
    COUNT(*) FILTER (WHERE image_url IS NOT NULL AND image_url NOT LIKE '%ik.imagekit.io%') as other_url_count,
    COUNT(*) FILTER (WHERE image_url IS NULL) as no_image_count,
    COUNT(*) as total_cafes
FROM cafes;



