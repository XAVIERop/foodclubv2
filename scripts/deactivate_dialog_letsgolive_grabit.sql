-- =====================================================
-- 🚫 DEACTIVATE CAFES
-- =====================================================
-- This script sets is_active = false for:
-- - Dialog
-- - Let's Go Live
-- - Grabit
-- =====================================================

UPDATE public.cafes
SET is_active = false,
    updated_at = NOW()
WHERE LOWER(name) LIKE '%dialog%'
   OR LOWER(name) LIKE '%lets go live%'
   OR LOWER(name) LIKE '%let''s go live%'
   OR LOWER(name) LIKE '%grabit%'
   OR slug = 'grabit';

-- Verify the update
SELECT 
  id,
  name,
  slug,
  is_active,
  updated_at
FROM public.cafes
WHERE LOWER(name) LIKE '%dialog%'
   OR LOWER(name) LIKE '%lets go live%'
   OR LOWER(name) LIKE '%let''s go live%'
   OR LOWER(name) LIKE '%grabit%'
   OR slug = 'grabit';

SELECT '✅ Cafes deactivated successfully!' as status;

