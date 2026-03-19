-- Enable all order types for Banna's Chowki for testing
-- This removes restrictions so you can test the payment flow

UPDATE public.cafes
SET 
  -- Enable accepting orders
  accepting_orders = true,
  accept_delivery_orders = true,
  accept_table_orders = true,
  
  -- Enable all order types
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Set time windows to 24/7 (00:00 to 23:59)
  delivery_start_time = '00:00:00',
  delivery_end_time = '23:59:59',
  delivery_crosses_midnight = false,
  
  dine_in_start_time = '00:00:00',
  dine_in_end_time = '23:59:59',
  
  takeaway_start_time = '00:00:00',
  takeaway_end_time = '23:59:59'
WHERE name ILIKE '%banna%chowki%'
   OR slug ILIKE '%bannas%chowki%'
   OR slug ILIKE '%bannachowki%';

-- Verify the update
SELECT 
  id,
  name,
  accepting_orders,
  accept_delivery_orders,
  accept_table_orders,
  delivery_enabled,
  dine_in_enabled,
  takeaway_enabled,
  delivery_start_time,
  delivery_end_time,
  dine_in_start_time,
  dine_in_end_time,
  takeaway_start_time,
  takeaway_end_time
FROM public.cafes
WHERE name ILIKE '%banna%chowki%'
   OR slug ILIKE '%bannas%chowki%'
   OR slug ILIKE '%bannachowki%';









