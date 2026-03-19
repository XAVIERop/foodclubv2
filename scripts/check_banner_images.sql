-- Quick check to see what image URLs are in the database
SELECT 
  id,
  banner_type,
  display_order,
  title,
  image_url,
  CASE 
    WHEN image_url IS NULL THEN 'NULL (Placeholder)'
    WHEN image_url LIKE 'https://%' THEN 'Full URL'
    WHEN image_url LIKE '/%' THEN 'Local Path'
    ELSE 'Other'
  END as url_type,
  is_active
FROM public.banners
WHERE banner_type = 'hero'
ORDER BY display_order;



