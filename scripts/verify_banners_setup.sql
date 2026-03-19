-- =====================================================
-- ✅ VERIFY BANNERS SETUP
-- =====================================================
-- Run this to verify that banners were created correctly
-- =====================================================

-- Check if banners table exists
SELECT 
  'Banners table exists' as status,
  COUNT(*) as total_banners
FROM public.banners;

-- Count banners by type
SELECT 
  banner_type,
  COUNT(*) as total,
  COUNT(CASE WHEN is_active THEN 1 END) as active,
  COUNT(CASE WHEN image_url IS NULL THEN 1 END) as placeholders,
  COUNT(CASE WHEN image_url IS NOT NULL THEN 1 END) as with_images
FROM public.banners
GROUP BY banner_type
ORDER BY banner_type;

-- View all active hero banners
SELECT 
  id,
  display_order,
  title,
  subtitle,
  CASE WHEN image_url IS NULL THEN 'Placeholder (gradient)' ELSE 'Has Image' END as image_status,
  cafe_slug,
  location_scope,
  is_active
FROM public.banners
WHERE banner_type = 'hero' AND is_active = true
ORDER BY display_order;

-- View all active promotional cards
SELECT 
  id,
  display_order,
  title,
  description,
  CASE WHEN image_url IS NULL THEN 'Placeholder (gradient)' ELSE 'Has Image' END as image_status,
  cafe_slug,
  location_scope,
  is_active
FROM public.banners
WHERE banner_type = 'promotional_card' AND is_active = true
ORDER BY display_order;

-- View all active mobile banners
SELECT 
  id,
  display_order,
  CASE WHEN image_url IS NULL THEN 'Placeholder (gradient)' ELSE 'Has Image' END as image_status,
  cafe_slug,
  location_scope,
  is_active
FROM public.banners
WHERE banner_type = 'mobile' AND is_active = true
ORDER BY display_order;

-- Check for any issues
SELECT 
  'Issues found' as check_type,
  COUNT(*) as count
FROM public.banners
WHERE banner_type NOT IN ('hero', 'promotional_card', 'mobile')
   OR view_type NOT IN ('desktop', 'mobile', 'both')
   OR (location_scope IS NOT NULL AND location_scope NOT IN ('ghs', 'off_campus', 'all'));

-- Summary
SELECT 
  '✅ Setup Complete!' as status,
  (SELECT COUNT(*) FROM public.banners WHERE banner_type = 'hero' AND is_active = true) as active_hero_banners,
  (SELECT COUNT(*) FROM public.banners WHERE banner_type = 'promotional_card' AND is_active = true) as active_promo_cards,
  (SELECT COUNT(*) FROM public.banners WHERE banner_type = 'mobile' AND is_active = true) as active_mobile_banners;



