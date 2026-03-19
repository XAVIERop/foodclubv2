-- =====================================================
-- 🚫 DEACTIVATE ALL SWJ BANNERS
-- =====================================================
-- This script deactivates all SWJ-related banners
-- from the banners table. The event is over, so
-- these banners should no longer be displayed.
-- =====================================================

-- Deactivate banners that contain SWJ-related content
-- This includes banners with:
-- - SWJ in title, subtitle, or description
-- - Startup Weekend in title, subtitle, or description
-- - navigate_to_swj button action
-- - Any other SWJ-related identifiers

UPDATE public.banners
SET 
  is_active = false,
  updated_at = now()
WHERE 
  is_active = true
  AND (
    -- Check title, subtitle, description for SWJ references
    LOWER(COALESCE(title, '')) LIKE '%swj%'
    OR LOWER(COALESCE(subtitle, '')) LIKE '%swj%'
    OR LOWER(COALESCE(description, '')) LIKE '%swj%'
    OR LOWER(COALESCE(title, '')) LIKE '%startup weekend%'
    OR LOWER(COALESCE(subtitle, '')) LIKE '%startup weekend%'
    OR LOWER(COALESCE(description, '')) LIKE '%startup weekend%'
    OR LOWER(COALESCE(title, '')) LIKE '%jaipur%'
    OR LOWER(COALESCE(subtitle, '')) LIKE '%jaipur%'
    OR LOWER(COALESCE(description, '')) LIKE '%jaipur%'
    -- Check button action
    OR button_action = 'navigate_to_swj'
    -- Check for specific SWJ dates (23rd-25th January 2026)
    OR LOWER(COALESCE(title, '')) LIKE '%23rd%'
    OR LOWER(COALESCE(title, '')) LIKE '%25th%'
    OR LOWER(COALESCE(title, '')) LIKE '%january 2026%'
  );

-- Show summary of deactivated banners
SELECT 
  id,
  banner_type,
  view_type,
  title,
  subtitle,
  button_action,
  is_active,
  updated_at
FROM public.banners
WHERE 
  is_active = false
  AND updated_at >= now() - interval '1 minute'
ORDER BY updated_at DESC;

-- Show remaining active banners
SELECT 
  COUNT(*) as active_banner_count,
  banner_type,
  view_type
FROM public.banners
WHERE is_active = true
GROUP BY banner_type, view_type
ORDER BY banner_type, view_type;

