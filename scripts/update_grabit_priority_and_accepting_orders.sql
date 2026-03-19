-- Update Grabit cafe: Set priority to 99 and accepting_orders to false
UPDATE public.cafes
SET 
    priority = 99,
    accepting_orders = false,
    updated_at = NOW()
WHERE 
    LOWER(name) LIKE '%grabit%'
    OR slug = 'grabit';

-- Show the updated result
SELECT 
    id,
    name,
    slug,
    priority,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    updated_at
FROM public.cafes
WHERE 
    LOWER(name) LIKE '%grabit%'
    OR slug = 'grabit';

