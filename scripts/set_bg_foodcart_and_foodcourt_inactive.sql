-- Set is_active to false for BG The Food Cart and Food Court cafes
-- This will hide these cafes from the customer-facing app

UPDATE public.cafes
SET 
    is_active = false,
    updated_at = now()
WHERE 
    -- BG The Food Cart
    (name ILIKE '%bg%food%cart%' OR name ILIKE '%bg the food cart%' OR slug ILIKE '%bg%food%cart%' OR slug = 'bg-the-food-cart')
    OR
    -- Food Court
    (name ILIKE '%food court%' OR name = 'FOOD COURT' OR slug ILIKE '%food%court%' OR slug = 'food-court' OR slug = 'foodcourt');

-- Verify the update
SELECT 
    id,
    name,
    slug,
    is_active,
    accepting_orders,
    updated_at
FROM public.cafes
WHERE 
    (name ILIKE '%bg%food%cart%' OR name ILIKE '%bg the food cart%' OR slug ILIKE '%bg%food%cart%' OR slug = 'bg-the-food-cart')
    OR
    (name ILIKE '%food court%' OR name = 'FOOD COURT' OR slug ILIKE '%food%court%' OR slug = 'food-court' OR slug = 'foodcourt')
ORDER BY name;

SELECT '✅ BG The Food Cart and Food Court cafes have been set to inactive (is_active = false)' as status;



