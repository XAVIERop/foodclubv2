-- Update Delivery Charges by Location Scope
-- This script updates all cafes based on their location_scope

-- Update all GHS cafes to ₹10
UPDATE public.cafes
SET delivery_charge = 10
WHERE (location_scope = 'ghs' OR location_scope IS NULL)
  AND is_active = true;

-- Update all off-campus cafes to ₹25
UPDATE public.cafes
SET delivery_charge = 25
WHERE location_scope = 'off_campus'
  AND is_active = true;

-- Verify the updates
SELECT 
  location_scope,
  COUNT(*) as cafe_count,
  MIN(delivery_charge) as min_charge,
  MAX(delivery_charge) as max_charge,
  AVG(delivery_charge) as avg_charge
FROM public.cafes
WHERE is_active = true
GROUP BY location_scope
ORDER BY location_scope;

-- Show all cafes with their delivery charges
SELECT 
  name,
  location_scope,
  delivery_charge,
  CASE 
    WHEN delivery_charge IS NULL THEN '⚠️ NULL (will use default)'
    ELSE '✅ Set'
  END as status
FROM public.cafes
WHERE is_active = true
ORDER BY location_scope, name;





