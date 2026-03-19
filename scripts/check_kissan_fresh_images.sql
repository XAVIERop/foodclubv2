-- =====================================================
-- CHECK KISSAN FRESH IMAGE URLs
-- =====================================================
-- This query shows the actual image URLs stored in database
-- =====================================================

SELECT 
    mi.id,
    mi.name,
    mi.image_url,
    LENGTH(mi.image_url) as url_length,
    CASE 
        WHEN mi.image_url IS NULL THEN '❌ NULL'
        WHEN mi.image_url = '' THEN '❌ Empty'
        WHEN mi.image_url LIKE 'https://ik.imagekit.io%' THEN '✅ ImageKit URL'
        WHEN mi.image_url LIKE 'http%' THEN '✅ Full URL'
        ELSE '⚠️ Other format'
    END as url_type,
    -- Check if URL has proper encoding
    CASE 
        WHEN mi.image_url LIKE '% %' THEN '⚠️ Has spaces (should be %20)'
        WHEN mi.image_url LIKE '%20%' THEN '✅ Has URL encoding'
        ELSE 'ℹ️ No spaces'
    END as encoding_status
FROM public.menu_items mi
JOIN public.cafes c ON mi.cafe_id = c.id
WHERE c.slug = 'kissanfresh'
ORDER BY mi.name;

