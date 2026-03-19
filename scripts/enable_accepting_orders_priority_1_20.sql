-- Enable accepting orders for cafes with priority 1-20
-- This will set accepting_orders = true for all cafes where priority is between 1 and 20

UPDATE public.cafes
SET 
    accepting_orders = true,
    updated_at = NOW()
WHERE 
    priority >= 1 
    AND priority <= 20
    AND (accepting_orders = false OR accepting_orders IS NULL);

-- Show the results
SELECT 
    id,
    name,
    priority,
    accepting_orders,
    accept_delivery_orders,
    accept_table_orders,
    updated_at
FROM public.cafes
WHERE priority >= 1 AND priority <= 20
ORDER BY priority ASC;

