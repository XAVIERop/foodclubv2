-- Update Missing Cafe Images to ImageKit URLs
-- Run this after identifying which cafes need updates
-- Replace the ImageKit URLs below with your actual ImageKit URLs

-- IMPORTANT: Update the URLs below with your actual ImageKit URLs from ImageKit Dashboard

-- Example updates for cafes that might be missing:
-- (Uncomment and update with actual ImageKit URLs)

/*
-- Update cafes with non-ImageKit URLs
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/[cafe-image].png',
    updated_at = NOW()
WHERE name = '[Cafe Name]' 
  AND image_url IS NOT NULL 
  AND image_url NOT LIKE '%ik.imagekit.io%';

-- Update cafes with no image URL
UPDATE cafes 
SET image_url = 'https://ik.imagekit.io/foodclub/[cafe-image].png',
    updated_at = NOW()
WHERE name = '[Cafe Name]' 
  AND image_url IS NULL;
*/

-- Template for common cafes (update with actual ImageKit URLs):
/*
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/chatkara_card.png', updated_at = NOW() WHERE LOWER(name) LIKE '%chatkara%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/cookhouse_card.png', updated_at = NOW() WHERE LOWER(name) LIKE '%cook house%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/dialog_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%dialog%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/minimeals_cardhome.png', updated_at = NOW() WHERE LOWER(name) LIKE '%mini meals%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/munchbox_card.png', updated_at = NOW() WHERE LOWER(name) LIKE '%munch box%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/punjabitadka_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%punjabi tadka%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/tasteofindia_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%taste of india%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/havmor_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%havmor%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/stardom_card.webp', updated_at = NOW() WHERE LOWER(name) LIKE '%stardom%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/foodcourt_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%food court%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/china_card.png', updated_at = NOW() WHERE LOWER(name) LIKE '%china town%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/teatradition_card.jpeg', updated_at = NOW() WHERE LOWER(name) LIKE '%tea tradition%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/letsgolive_card.jpg', updated_at = NOW() WHERE LOWER(name) LIKE '%let%go live%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/wafflefitnfresh_card.jpeg', updated_at = NOW() WHERE LOWER(name) LIKE '%waffle fit%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
UPDATE cafes SET image_url = 'https://ik.imagekit.io/foodclub/thewaffleco.png', updated_at = NOW() WHERE LOWER(name) LIKE '%waffle co%' AND (image_url IS NULL OR image_url NOT LIKE '%ik.imagekit.io%');
*/

-- After running the identification script, you'll know which cafes need updates
-- Then uncomment and customize the UPDATE statements above

-- Verify after updates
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



