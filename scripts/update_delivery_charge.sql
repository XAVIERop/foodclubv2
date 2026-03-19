-- Update Delivery Charge
-- Use this script to change the delivery charge

-- Example: Set delivery charge to ₹15
UPDATE public.app_settings
SET 
  setting_value = '15',  -- Change this value to your desired delivery charge
  updated_at = NOW()
WHERE setting_key = 'delivery_charge';

-- Or use the function:
-- SELECT update_delivery_charge(15);

-- Verify the update
SELECT 
  setting_key,
  setting_value as delivery_charge,
  description,
  updated_at
FROM public.app_settings
WHERE setting_key = 'delivery_charge';





