-- =====================================================
-- 🎯 ADD SWJ MOBILE BANNER TO HOMEPAGE
-- =====================================================
-- This script adds the SWJ (Startup Weekend Jaipur) mobile banner
-- as the first banner in the mobile banner sliding list, linking to /swj page
-- =====================================================

-- First, shift all existing mobile banners' display_order by +1
-- to make room for the SWJ banner at position 0
UPDATE public.banners
SET display_order = display_order + 1
WHERE banner_type = 'mobile'
  AND is_active = true;

-- Insert the SWJ mobile banner as the first banner (display_order = 0)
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
  'mobile',                    -- Mobile banner type
  'mobile',                     -- Show only on mobile
  0,                            -- First position (lowest display_order = first)
  NULL,                         -- No title (image has text)
  NULL,                         -- No subtitle (image has text)
  NULL,                         -- No description (image has text)
  NULL,                         -- No button text (entire image is clickable)
  'navigate_to_swj',            -- Action: navigate to /swj page
  'https://ik.imagekit.io/foodclub/Banners/web%20banners%20(984%20x%20408%20px)_20260123_131202_0000.png?updatedAt=1769154178860', -- Image URL
  'bg-gradient-to-r from-blue-600 to-purple-700', -- Background color (fallback)
  'text-white',                 -- Text color
  'all',                        -- Available to all users (GHS and off-campus)
  true                          -- Active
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
WHERE banner_type = 'mobile'
  AND button_action = 'navigate_to_swj'
ORDER BY display_order ASC;

SELECT '✅ SWJ mobile banner added to homepage as first banner!' as status;

