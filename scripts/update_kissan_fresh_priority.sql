-- =====================================================
-- UPDATE KISSAN FRESH CAFE PRIORITY
-- =====================================================
-- This script updates the priority of Kissan Fresh cafe to 1
-- =====================================================

-- Update Kissan Fresh cafe priority
UPDATE public.cafes 
SET 
    priority = 1,
    updated_at = NOW()
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

-- Verify the update
SELECT 
    id,
    name,
    slug,
    priority,
    updated_at,
    CASE 
        WHEN priority = 1 THEN '✅ Priority Set to 1'
        ELSE '⚠️ Priority: ' || priority::TEXT
    END as priority_status
FROM public.cafes 
WHERE LOWER(name) LIKE '%kissan%fresh%' OR slug = 'kissanfresh';

-- Show current top priority cafes (for reference)
SELECT 
    'TOP PRIORITY CAFES' as info_type,
    name,
    priority,
    slug
FROM public.cafes 
WHERE is_active = true
ORDER BY priority ASC, name ASC
LIMIT 10;

