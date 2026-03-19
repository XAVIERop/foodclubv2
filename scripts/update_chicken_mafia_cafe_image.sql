-- =====================================================
-- 🖼️ UPDATE CHICKEN MAFIA CAFE IMAGE
-- =====================================================
-- This script updates the image_url for Chicken Mafia cafe
-- to use the new ImageKit URL
-- =====================================================

-- Update Chicken Mafia cafe image
UPDATE public.cafes
SET 
  image_url = 'https://ik.imagekit.io/foodclub/Cafe/Chicken%20Mafia/Untitled%20design%20(13).svg?updatedAt=1769506379703',
  updated_at = now()
WHERE 
  LOWER(name) LIKE '%chicken%mafia%'
  OR LOWER(name) = 'chicken mafia'
  OR slug = 'chicken-mafia';

-- Verify the update
SELECT 
  id,
  name,
  slug,
  image_url,
  updated_at
FROM public.cafes
WHERE 
  LOWER(name) LIKE '%chicken%mafia%'
  OR LOWER(name) = 'chicken mafia'
  OR slug = 'chicken-mafia';

SELECT '✅ Chicken Mafia cafe image updated successfully!' as status;

