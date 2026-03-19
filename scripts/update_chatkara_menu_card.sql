-- =====================================================
-- UPDATE CHATKARA MENU CARD URL
-- =====================================================
-- Updates the menu_card_url for Chatkara cafe
-- This URL will be used in the "View Menu" button on cafe cards
-- =====================================================

-- Ensure menu_card_url column exists (if not already added)
ALTER TABLE public.cafes ADD COLUMN IF NOT EXISTS menu_card_url TEXT;

-- Update Chatkara with the new menu PDF URL
UPDATE public.cafes
SET
    menu_card_url = 'https://ik.imagekit.io/foodclub/Menu/Chatkara/Chatkara%20Menu.pdf',
    updated_at = NOW()
WHERE slug = 'chatkara' OR LOWER(name) LIKE '%chatkara%';

-- Verify the update
SELECT
    id,
    name,
    slug,
    menu_card_url,
    updated_at
FROM public.cafes
WHERE slug = 'chatkara' OR LOWER(name) LIKE '%chatkara%';

