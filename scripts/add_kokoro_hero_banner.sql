-- =====================================================
-- 🎨 ADD KOKORO HERO BANNER
-- =====================================================
-- This script adds a hero banner for Kokoro cafe
-- as the first banner on desktop homepage
-- =====================================================

-- First, check if there are existing hero banners and get the lowest display_order
-- We'll set Kokoro banner to display_order 0 to make it first
DO $$
DECLARE
  min_display_order INTEGER;
BEGIN
  -- Get the minimum display_order from existing hero banners
  SELECT COALESCE(MIN(display_order), 0) INTO min_display_order
  FROM public.banners
  WHERE banner_type = 'hero' AND is_active = true;
  
  -- If there are existing banners, shift them down by 1
  -- This ensures Kokoro banner appears first
  IF min_display_order IS NOT NULL THEN
    UPDATE public.banners
    SET display_order = display_order + 1
    WHERE banner_type = 'hero' AND is_active = true;
  END IF;
END $$;

-- Insert Kokoro hero banner as the first banner (display_order = 0)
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
  'desktop',  -- Desktop only as requested
  0,  -- First position
  'Kokoro',
  'Authentic Japanese Cuisine',
  'Experience the finest Japanese flavors right here on campus.',
  'Order Now',
  'menu_kokoro',  -- Navigate to Kokoro menu
  'https://ik.imagekit.io/foodclub/Banners/Website/Kokoro.png?updatedAt=1767222028025',
  'bg-gradient-to-r from-red-600 to-orange-600',  -- Japanese-inspired colors
  'text-white',
  'kokoro',  -- Cafe slug
  'all',  -- Show for all users
  true
)
ON CONFLICT DO NOTHING;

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
  AND cafe_slug = 'kokoro'
ORDER BY display_order ASC;

-- Show all active hero banners in order
SELECT 
  display_order,
  title,
  cafe_slug,
  view_type,
  is_active
FROM public.banners
WHERE banner_type = 'hero' AND is_active = true
ORDER BY display_order ASC;

SELECT '✅ Kokoro hero banner added successfully as the first desktop banner!' as status;

