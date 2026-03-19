-- =====================================================
-- 🎯 ADD SWJ BANNER TO HOMEPAGE
-- =====================================================
-- This script adds the SWJ (Startup Weekend Jaipur) banner
-- as the first banner on the homepage, linking to /swj page
-- =====================================================

-- First, shift all existing hero banners' display_order by +1
-- to make room for the SWJ banner at position 0
UPDATE public.banners
SET display_order = display_order + 1
WHERE banner_type = 'hero'
  AND is_active = true;

-- Insert the SWJ banner as the first banner (display_order = 0)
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
  location_scope,
  is_active
) VALUES (
  'hero',                    -- Hero banner type
  'both',                    -- Show on both desktop and mobile
  0,                         -- First position (lowest display_order = first)
  NULL,                      -- No title (image has text)
  NULL,                      -- No subtitle (image has text)
  NULL,                      -- No description (image has text)
  NULL,                      -- No button text (entire image is clickable)
  'navigate_to_swj',         -- Action: navigate to /swj page
  'https://ik.imagekit.io/foodclub/Banners/web%20banners.svg', -- Image URL (SVG for desktop)
  'bg-gradient-to-r from-blue-600 to-purple-700', -- Background color (fallback)
  'text-white',              -- Text color
  'all',                     -- Available to all users (GHS and off-campus)
  true                       -- Active
)
ON CONFLICT DO NOTHING;

-- Verify the banner was added
SELECT 
  id,
  banner_type,
  display_order,
  title,
  subtitle,
  button_action,
  image_url,
  is_active
FROM public.banners
WHERE banner_type = 'hero'
  AND button_action = 'navigate_to_swj'
ORDER BY display_order ASC;

SELECT '✅ SWJ banner added to homepage as first banner!' as status;

