-- Add delivery_charge column to cafes table
-- This allows managing delivery charges per cafe via SQL

-- Add delivery_charge column if it doesn't exist
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10,2) DEFAULT NULL;

-- Add comment explaining the column
COMMENT ON COLUMN public.cafes.delivery_charge IS 'Delivery charge in rupees. If NULL, uses default based on location_scope (GHS: ₹10, Off-campus: ₹25)';

-- Set default delivery charges based on location_scope
-- GHS cafes: ₹10
UPDATE public.cafes
SET delivery_charge = 10
WHERE location_scope = 'ghs' OR location_scope IS NULL;

-- Off-campus cafes: ₹25
UPDATE public.cafes
SET delivery_charge = 25
WHERE location_scope = 'off_campus';

-- Verify the updates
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





