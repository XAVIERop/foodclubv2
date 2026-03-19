-- Update Delivery Charge for Specific Cafe
-- Replace 'CAFE_NAME' with the actual cafe name

-- Example 1: Update a specific cafe by name
UPDATE public.cafes
SET delivery_charge = 15  -- Change this to your desired delivery charge
WHERE LOWER(name) LIKE '%cafe_name%'  -- Replace 'cafe_name' with actual cafe name
   OR LOWER(name) = 'cafe_name';

-- Example 2: Update all GHS cafes to ₹12
UPDATE public.cafes
SET delivery_charge = 12
WHERE location_scope = 'ghs' OR location_scope IS NULL;

-- Example 3: Update all off-campus cafes to ₹30
UPDATE public.cafes
SET delivery_charge = 30
WHERE location_scope = 'off_campus';

-- Example 4: Update specific cafes by ID
-- UPDATE public.cafes
-- SET delivery_charge = 20
-- WHERE id = 'cafe-uuid-here';

-- Verify the update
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





