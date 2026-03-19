-- =====================================================
-- 🧹 REMOVE DUPLICATE SWJ MOBILE BANNERS
-- =====================================================
-- This script removes duplicate SWJ mobile banners,
-- keeping only the first one (lowest display_order or oldest)
-- =====================================================

DO $$
DECLARE
  banner_to_keep_id UUID;
  deleted_count INTEGER;
BEGIN
  -- Find the banner to keep (lowest display_order, or if tied, oldest created_at)
  SELECT id INTO banner_to_keep_id
  FROM public.banners
  WHERE banner_type = 'mobile'
    AND button_action = 'navigate_to_swj'
    AND is_active = true
  ORDER BY display_order ASC, created_at ASC
  LIMIT 1;
  
  IF banner_to_keep_id IS NULL THEN
    RAISE NOTICE 'No SWJ mobile banner found to keep';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Keeping SWJ mobile banner with ID: %', banner_to_keep_id;
  
  -- Delete all other SWJ mobile banners
  DELETE FROM public.banners
  WHERE banner_type = 'mobile'
    AND button_action = 'navigate_to_swj'
    AND id != banner_to_keep_id;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RAISE NOTICE 'Deleted % duplicate SWJ mobile banner(s)', deleted_count;
  
  -- Ensure the kept banner is at position 0
  UPDATE public.banners
  SET display_order = 0
  WHERE id = banner_to_keep_id;
  
  RAISE NOTICE 'Set kept banner display_order to 0';
  
END $$;

-- Verify the result
SELECT 
  id,
  banner_type,
  display_order,
  title,
  subtitle,
  button_action,
  image_url,
  created_at,
  is_active
FROM public.banners
WHERE banner_type = 'mobile'
  AND button_action = 'navigate_to_swj'
ORDER BY display_order ASC, created_at ASC;

SELECT '✅ Duplicate SWJ mobile banners removed!' as status;

