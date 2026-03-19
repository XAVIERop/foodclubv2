-- Add commission and distance tracking to orders table
-- This enables tracking of:
-- 1. Commission (10% from off-campus cafes)
-- 2. Delivery distance (for distance-based delivery charges)

-- Add commission_amount column
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS commission_amount NUMERIC(10,2) DEFAULT 0;

-- Add delivery_distance_km column
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_distance_km NUMERIC(10,2) DEFAULT NULL;

-- Add comments
COMMENT ON COLUMN public.orders.commission_amount IS 'Commission amount (10% of order total excluding delivery) for off-campus cafes. 0 for GHS cafes.';
COMMENT ON COLUMN public.orders.delivery_distance_km IS 'Distance in km from cafe to delivery location. Calculated in real-time at checkout.';

-- Create index for commission reporting
CREATE INDEX IF NOT EXISTS idx_orders_commission ON public.orders(commission_amount) WHERE commission_amount > 0;

-- Create index for distance-based queries
CREATE INDEX IF NOT EXISTS idx_orders_delivery_distance ON public.orders(delivery_distance_km) WHERE delivery_distance_km IS NOT NULL;


