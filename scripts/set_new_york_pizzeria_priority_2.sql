-- Set New York Pizzeria priority to 2
-- This script updates the priority field for New York Pizzeria cafe

UPDATE public.cafes 
SET priority = 2
WHERE LOWER(name) LIKE '%new york%pizzeria%'
   OR LOWER(name) = 'new york pizzeria'
   OR (LOWER(name) LIKE '%new%york%' AND LOWER(name) LIKE '%pizzeria%');

-- Verify the update
SELECT 
    id,
    name,
    slug,
    priority,
    accepting_orders,
    is_active,
    type,
    location,
    hours
FROM public.cafes
WHERE LOWER(name) LIKE '%new york%pizzeria%'
   OR LOWER(name) = 'new york pizzeria'
   OR (LOWER(name) LIKE '%new%york%' AND LOWER(name) LIKE '%pizzeria%')
ORDER BY priority;





