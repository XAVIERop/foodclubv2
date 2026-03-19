-- =====================================================
-- Fix Banna's Chowki Mobile Banner: Use PNG image, remove text overlay
-- =====================================================

-- Update image to PNG and clear title/subtitle/button so only the image shows
UPDATE public.banners
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Banners/Mobile/Banna''s%20Chowki%20(1).png',
  title = NULL,
  subtitle = NULL,
  button_text = NULL,
  description = NULL
WHERE cafe_slug = 'bannaschowki'
  AND is_active = true;

-- Verify
SELECT id, banner_type, view_type, display_order, title, subtitle, button_text, image_url, cafe_slug, button_action, is_active
FROM public.banners
WHERE cafe_slug = 'bannaschowki';
