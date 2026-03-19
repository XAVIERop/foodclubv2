-- Add self_delivery column to cafes table
-- self_delivery = true  → cafe handles its own deliveries (delivery charge is their revenue)
-- self_delivery = false → Food Club handles delivery (delivery charge goes to platform)

-- 1. Add the column (default false for off-campus cafes)
ALTER TABLE public.cafes ADD COLUMN IF NOT EXISTS self_delivery BOOLEAN DEFAULT false;

-- 2. All GHS cafes do self-delivery
UPDATE public.cafes SET self_delivery = true WHERE location_scope = 'ghs';

-- 3. Specific off-campus cafes that do self-delivery
UPDATE public.cafes SET self_delivery = true WHERE location_scope = 'off_campus' AND (
  LOWER(name) LIKE '%new york%' OR
  LOWER(name) LIKE '%amor%' OR
  LOWER(name) LIKE '%kissan%'
);

-- 4. Verify the changes
SELECT id, name, location_scope, self_delivery FROM public.cafes ORDER BY location_scope, name;

