-- =====================================================
-- 🎨 ADD LOYALTY POINTS BANNER
-- =====================================================
-- This script adds the loyalty points banner
-- as the first banner on desktop homepage
-- =====================================================

-- First, shift all existing desktop hero banners' display_order by +1
-- to make room for the loyalty points banner at position 0
UPDATE public.banners
SET display_order = display_order + 1
WHERE banner_type = 'hero'
  AND (view_type = 'desktop' OR view_type = 'both')
  AND is_active = true;

-- Insert the loyalty points banner as the first banner (display_order = 0)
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
  'desktop',                 -- Desktop only as requested
  0,                         -- First position (lowest display_order = first)
  NULL,                      -- No title (image has text)
  NULL,                      -- No subtitle (image has text)
  NULL,                      -- No description (image has text)
  NULL,                      -- No button text (entire image is clickable)
  'navigate_to_points',      -- Action: navigate to /points page
  'https://ik.imagekit.io/foodclub/Banners/Website/loyalty%20points%20banner.svg?updatedAt=1769815953608', -- Image URL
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
  view_type,
  display_order,
  title,
  subtitle,
  button_action,
  image_url,
  is_active,
  created_at
FROM public.banners
WHERE banner_type = 'hero'
  AND button_action = 'navigate_to_points'
ORDER BY display_order ASC;

SELECT '✅ Loyalty points banner added to homepage as first desktop banner!' as status;

