-- Fix Remaining Cafe Images
-- This script identifies cafes that need ImageKit URLs updated

-- 1. Show cafes with non-ImageKit URLs (need to be updated)
SELECT 
    '⚠️ Non-ImageKit URL' as status,
    name,
    image_url,
    'Needs update to ImageKit URL' as action
FROM cafes
WHERE image_url IS NOT NULL 
  AND image_url NOT LIKE '%ik.imagekit.io%'
ORDER BY name;

-- 2. Show cafes with no image URL (need ImageKit URLs added)
SELECT 
    '❌ No Image URL' as status,
    name,
    image_url,
    'Needs ImageKit URL added' as action
FROM cafes
WHERE image_url IS NULL
ORDER BY name;

-- 3. Show all cafes with their current status
SELECT 
    name,
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN '✅ ImageKit'
        WHEN image_url IS NOT NULL THEN '⚠️ Other URL'
        ELSE '❌ No Image'
    END as image_status,
    image_url,
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN NULL
        WHEN image_url IS NOT NULL THEN 'Update to ImageKit URL'
        ELSE 'Add ImageKit URL'
    END as action_needed
FROM cafes
ORDER BY 
    CASE 
        WHEN image_url LIKE '%ik.imagekit.io%' THEN 1
        WHEN image_url IS NOT NULL THEN 2
        ELSE 3
    END,
    name;

-- 4. Summary
SELECT 
    COUNT(*) FILTER (WHERE image_url LIKE '%ik.imagekit.io%') as imagekit_count,
    COUNT(*) FILTER (WHERE image_url IS NOT NULL AND image_url NOT LIKE '%ik.imagekit.io%') as other_url_count,
    COUNT(*) FILTER (WHERE image_url IS NULL) as no_image_count,
    COUNT(*) as total_cafes
FROM cafes;



