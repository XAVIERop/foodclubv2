-- =====================================================
-- 🎯 UPDATE SWJ MOBILE BANNER IMAGE
-- =====================================================
-- This script updates the SWJ mobile banner image URL
-- to use the new SVG image
-- =====================================================

DO $$
DECLARE
    updated_count INTEGER;
BEGIN
    RAISE NOTICE 'Updating SWJ mobile banner image...';

    -- Update the image_url for SWJ mobile banners
    UPDATE public.banners
    SET
        image_url = 'https://ik.imagekit.io/foodclub/Banners/web%20banners%20(984%20x%20408%20px)_20260123_135035_0000.svg',
        updated_at = NOW()
    WHERE
        banner_type = 'mobile'
        AND button_action = 'navigate_to_swj';

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated % SWJ mobile banner(s).', updated_count;

    -- Verify the changes
    RAISE NOTICE 'Verifying SWJ mobile banners after update:';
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
        updated_at
    FROM public.banners
    WHERE banner_type = 'mobile'
      AND button_action = 'navigate_to_swj'
    ORDER BY display_order ASC, created_at ASC;

    SELECT '✅ SWJ mobile banner image updated successfully!' as status;

END $$;

