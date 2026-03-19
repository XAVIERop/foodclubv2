-- Add Beverages category to Punjabi Tadka and Munch Box
-- This script adds 'Beverages' to the cuisine_categories array for these cafes

-- =====================================================
-- 1. PUNJABI TADKA: Add Beverages to existing categories
-- =====================================================
-- Current: ['Pizza', 'North Indian', 'Chinese', 'Multi-Cuisine']
-- Updated: ['Pizza', 'North Indian', 'Chinese', 'Beverages', 'Multi-Cuisine']
UPDATE public.cafes 
SET cuisine_categories = ARRAY['Pizza', 'North Indian', 'Chinese', 'Beverages', 'Multi-Cuisine']
WHERE name = 'Punjabi Tadka';

-- =====================================================
-- 2. MUNCH BOX: Add Beverages to existing categories
-- =====================================================
-- Current: ['Pizza', 'North Indian', 'Chinese', 'Fast Food', 'Multi-Cuisine']
-- Updated: ['Pizza', 'North Indian', 'Chinese', 'Fast Food', 'Beverages', 'Multi-Cuisine']
UPDATE public.cafes 
SET cuisine_categories = ARRAY['Pizza', 'North Indian', 'Chinese', 'Fast Food', 'Beverages', 'Multi-Cuisine']
WHERE name = 'Munch Box';

-- =====================================================
-- 3. VERIFY THE UPDATES
-- =====================================================
SELECT 
    name,
    priority,
    cuisine_categories,
    CASE 
        WHEN 'Beverages' = ANY(cuisine_categories) THEN '✅ Has Beverages'
        ELSE '❌ Missing Beverages'
    END as beverages_status
FROM public.cafes 
WHERE name IN ('Punjabi Tadka', 'Munch Box')
ORDER BY priority;

