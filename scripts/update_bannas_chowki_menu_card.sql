-- =====================================================
-- UPDATE BANNA'S CHOWKI MENU CARD URL
-- =====================================================
-- Updates the menu_card_url for Banna's Chowki cafe
-- This URL will be used in the "View Menu" button on cafe cards
-- =====================================================

-- Ensure menu_card_url column exists (if not already added)
ALTER TABLE public.cafes ADD COLUMN IF NOT EXISTS menu_card_url TEXT;

-- Update Banna's Chowki with the new menu PDF URL
UPDATE public.cafes
SET
    menu_card_url = 'https://ik.imagekit.io/foodclub/Menu/Bannas%20Chowki/Bannas%20Chowki%20Menu.pdf?updatedAt=1771613833874',
    updated_at = NOW()
WHERE slug = 'bannas-chowki' OR LOWER(name) LIKE '%banna%chowki%';

-- Verify the update
SELECT
    id,
    name,
    slug,
    menu_card_url,
    updated_at
FROM public.cafes
WHERE slug = 'bannas-chowki' OR LOWER(name) LIKE '%banna%chowki%';

