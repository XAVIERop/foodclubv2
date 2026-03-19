-- =====================================================
-- 🎨 ADD KISSAN FRESH HERO BANNER
-- =====================================================
-- This script adds a hero banner for Kissan Fresh cafe
-- as a large banner on desktop homepage
-- =====================================================

-- Check existing hero banners to determine display_order
DO $$
DECLARE
  max_display_order INTEGER;
  kissan_fresh_cafe_id UUID;
BEGIN
  -- Get Kissan Fresh cafe ID
  SELECT id INTO kissan_fresh_cafe_id
  FROM public.cafes
  WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';
  
  -- Get the maximum display_order from existing hero banners
  SELECT COALESCE(MAX(display_order), -1) INTO max_display_order
  FROM public.banners
  WHERE banner_type = 'hero' AND is_active = true;
  
  -- Insert Kissan Fresh hero banner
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
    cafe_id,
    cafe_slug,
    location_scope,
    is_active
  ) VALUES (
    'hero',
    'desktop',  -- Desktop only as requested
    max_display_order + 1,  -- Add after existing banners
    'Kissan Fresh',
    'Fresh Fruits Delivered',
    'Fresh fruits delivered to your doorstep! We offer a wide variety of fresh, seasonal fruits including bananas, strawberries, pineapples, watermelons, grapes, apples, dragon fruit, kiwi, oranges, and custom mix fruit boxes.',
    'Order Now',
    'menu_kissanfresh',  -- Navigate to Kissan Fresh menu
    'https://ik.imagekit.io/foodclub/Kissan%20Fresh/2147968680.jpg?updatedAt=1770116338256',
    'bg-gradient-to-r from-green-500 to-lime-600',  -- Fresh fruit colors
    'text-white',
    kissan_fresh_cafe_id,
    'kissanfresh',
    'all',  -- Show for all users
    true
  )
  ON CONFLICT DO NOTHING;
  
  RAISE NOTICE 'Kissan Fresh hero banner added with display_order: %', max_display_order + 1;
END $$;

-- Verify the banner was added
SELECT 
  id,
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  image_url,
  cafe_slug,
  location_scope,
  is_active,
  created_at
FROM public.banners
WHERE banner_type = 'hero' 
  AND cafe_slug = 'kissanfresh'
ORDER BY display_order DESC;

-- Show all hero banners ordered by display_order
SELECT 
  'ALL HERO BANNERS' as info_type,
  display_order,
  title,
  subtitle,
  cafe_slug,
  view_type,
  is_active
FROM public.banners
WHERE banner_type = 'hero'
ORDER BY display_order ASC;

