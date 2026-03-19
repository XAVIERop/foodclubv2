-- =====================================================
-- 🧹 UPDATE EXISTING SWJ BANNERS - REMOVE TEXT
-- =====================================================
-- This script updates existing SWJ banners to remove
-- title, subtitle, description, and button_text
-- so only the image is displayed (image has text)
-- =====================================================

-- Update mobile SWJ banners
UPDATE public.banners
SET 
  title = NULL,
  subtitle = NULL,
  description = NULL,
  button_text = NULL,
  updated_at = NOW()
WHERE banner_type = 'mobile'
  AND button_action = 'navigate_to_swj';

-- Update hero (desktop) SWJ banners
UPDATE public.banners
SET 
  title = NULL,
  subtitle = NULL,
  description = NULL,
  button_text = NULL,
  updated_at = NOW()
WHERE banner_type = 'hero'
  AND button_action = 'navigate_to_swj';

-- Verify the updates
SELECT 
  id,
  banner_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url,
  is_active
FROM public.banners
WHERE button_action = 'navigate_to_swj'
ORDER BY banner_type, display_order ASC;

SELECT '✅ SWJ banners updated - text and buttons removed!' as status;

