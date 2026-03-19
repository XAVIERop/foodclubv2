-- =====================================================
-- UPDATE HEAVEN CAFE IMAGE
-- =====================================================
-- Updates only the image_url for Heaven Cafe
-- =====================================================

UPDATE public.cafes
SET
    image_url = 'https://ik.imagekit.io/foodclub/Cafe/Heaven%20Cafe/mushroom-pizza-with-tomato-sauce-served-round-bamboo-board.jpg?updatedAt=1771594175149',
    updated_at = NOW()
WHERE slug = 'heavencafe' OR LOWER(name) LIKE '%heaven%cafe%';

-- Verify the update
SELECT
    id,
    name,
    slug,
    image_url,
    updated_at
FROM public.cafes
WHERE slug = 'heavencafe' OR LOWER(name) LIKE '%heaven%cafe%';

