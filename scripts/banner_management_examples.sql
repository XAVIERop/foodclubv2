-- =====================================================
-- 📋 BANNER MANAGEMENT SQL EXAMPLES
-- =====================================================
-- Quick reference for managing banners via SQL
-- =====================================================

-- =====================================================
-- ADD BANNERS
-- =====================================================

-- Add a new hero banner with image
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES (
  'hero',
  'both',
  2,
  'Discover Amazing Cafe',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'menu_chatkara',
  'https://ik.imagekit.io/foodclub/Banners/Website/your-banner.png',
  'bg-gradient-to-r from-blue-600 to-purple-700',
  'text-white',
  'chatkara',
  'all',
  true
);

-- Add a placeholder hero banner (no image = automatic gradient)
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url, -- NULL = placeholder
  background_color,
  text_color,
  location_scope,
  is_active
) VALUES (
  'hero',
  'both',
  5,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL, -- No image = automatic placeholder
  'bg-gradient-to-r from-purple-600 to-indigo-700',
  'text-white',
  'all',
  true
);

-- Add a promotional card
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  cafe_slug,
  is_active
) VALUES (
  'promotional_card',
  'desktop',
  3,
  'Special Offer',
  'Check out our amazing deals',
  'Order Now →',
  'menu_pizza-bakers',
  'https://ik.imagekit.io/foodclub/Banners/Website/promo.png',
  'bg-gradient-to-br from-yellow-400 to-red-500',
  'pizza-bakers',
  true
);

-- Add a mobile banner
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES (
  'mobile',
  'mobile',
  6,
  'https://ik.imagekit.io/foodclub/Banners/Mobile/mobile-banner.png',
  'bg-red-600',
  'text-white',
  'newyorkpizzeria',
  'all',
  true
);

-- =====================================================
-- UPDATE BANNERS
-- =====================================================

-- Update banner image
UPDATE public.banners
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Banners/Website/new-image.png',
  updated_at = now()
WHERE id = 'banner-uuid-here';

-- Update banner order
UPDATE public.banners
SET display_order = 0
WHERE id = 'banner-uuid-here';

-- Update banner content
UPDATE public.banners
SET 
  title = 'New Title',
  subtitle = 'New Subtitle',
  description = 'New description',
  button_text = 'New Button Text',
  updated_at = now()
WHERE id = 'banner-uuid-here';

-- =====================================================
-- SHOW/HIDE BANNERS
-- =====================================================

-- Hide a banner (soft delete)
UPDATE public.banners
SET 
  is_active = false,
  updated_at = now()
WHERE id = 'banner-uuid-here';

-- Show a banner
UPDATE public.banners
SET 
  is_active = true,
  updated_at = now()
WHERE id = 'banner-uuid-here';

-- =====================================================
-- REORDER BANNERS
-- =====================================================

-- Move banner to first position
UPDATE public.banners
SET display_order = 0
WHERE id = 'banner-uuid-here';

-- Move banner to second position
UPDATE public.banners
SET display_order = 1
WHERE id = 'banner-uuid-here';

-- Reorder all hero banners (example)
UPDATE public.banners
SET display_order = CASE id
  WHEN 'banner-1-uuid' THEN 0
  WHEN 'banner-2-uuid' THEN 1
  WHEN 'banner-3-uuid' THEN 2
  ELSE display_order
END
WHERE banner_type = 'hero';

-- =====================================================
-- DELETE BANNERS
-- =====================================================

-- Delete a banner (permanent)
DELETE FROM public.banners
WHERE id = 'banner-uuid-here';

-- =====================================================
-- VIEW BANNERS
-- =====================================================

-- View all active banners
SELECT 
  id,
  banner_type,
  view_type,
  display_order,
  title,
  image_url,
  cafe_slug,
  location_scope,
  is_active,
  created_at
FROM public.banners
WHERE is_active = true
ORDER BY banner_type, display_order;

-- View hero banners only
SELECT * FROM public.banners
WHERE banner_type = 'hero' AND is_active = true
ORDER BY display_order;

-- View promotional cards only
SELECT * FROM public.banners
WHERE banner_type = 'promotional_card' AND is_active = true
ORDER BY display_order;

-- View mobile banners only
SELECT * FROM public.banners
WHERE banner_type = 'mobile' AND is_active = true
ORDER BY display_order;

-- View banners with placeholders (no image)
SELECT 
  id,
  banner_type,
  title,
  background_color,
  display_order
FROM public.banners
WHERE image_url IS NULL AND is_active = true
ORDER BY banner_type, display_order;

-- =====================================================
-- BULK OPERATIONS
-- =====================================================

-- Hide all banners of a type
UPDATE public.banners
SET is_active = false
WHERE banner_type = 'hero';

-- Show all banners of a type
UPDATE public.banners
SET is_active = true
WHERE banner_type = 'hero';

-- Delete all inactive banners
DELETE FROM public.banners
WHERE is_active = false;

-- =====================================================
-- HELPER QUERIES
-- =====================================================

-- Count banners by type
SELECT 
  banner_type,
  COUNT(*) as total,
  COUNT(CASE WHEN is_active THEN 1 END) as active,
  COUNT(CASE WHEN image_url IS NULL THEN 1 END) as placeholders
FROM public.banners
GROUP BY banner_type;

-- Find banners for a specific cafe
SELECT * FROM public.banners
WHERE cafe_slug = 'chatkara' OR cafe_id = 'cafe-uuid-here'
ORDER BY banner_type, display_order;

-- Find banners by location scope
SELECT * FROM public.banners
WHERE location_scope = 'off_campus' AND is_active = true
ORDER BY banner_type, display_order;



