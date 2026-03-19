-- =====================================================
-- UPDATE HOUSE OF TIKKA'S CAFE IMAGE
-- =====================================================
-- Updates only the image_url for House of Tikka's cafe
-- =====================================================

UPDATE public.cafes
SET
    image_url = 'https://ik.imagekit.io/foodclub/Cafe/House%20Of%20Tikkas/2152002832.jpg?updatedAt=1771594232068',
    updated_at = NOW()
WHERE slug = 'houseoftikkas' OR LOWER(name) LIKE '%house%tikka%';

-- Verify the update
SELECT
    id,
    name,
    slug,
    image_url,
    updated_at
FROM public.cafes
WHERE slug = 'houseoftikkas' OR LOWER(name) LIKE '%house%tikka%';

