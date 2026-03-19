-- =====================================================
-- UPDATE KOKO'RO CAFE PRIORITY TO 1
-- =====================================================
-- This will make Koko'ro appear at the top of the homepage
-- =====================================================

UPDATE public.cafes
SET 
  priority = 1,
  updated_at = NOW()
WHERE 
  slug = 'kokoro' 
  OR LOWER(name) LIKE '%koko%ro%'
  OR LOWER(name) LIKE '%kokoro%';

-- Verify the update
SELECT 
  'Koko''ro Priority Updated:' as status,
  name,
  slug,
  priority,
  accepting_orders,
  accept_delivery_orders,
  accept_table_orders,
  is_active
FROM public.cafes
WHERE 
  slug = 'kokoro' 
  OR LOWER(name) LIKE '%koko%ro%'
  OR LOWER(name) LIKE '%kokoro%';

SELECT '✅ Koko''ro priority updated to 1!' as status;

