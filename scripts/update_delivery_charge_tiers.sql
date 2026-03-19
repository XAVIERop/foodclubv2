-- Update Delivery Charge Tiers (Order Value Based)
-- These are used for the dynamic delivery fee calculation based on order value

-- Tier 1: Orders below ₹200
UPDATE public.app_settings
SET setting_value = '30', updated_at = NOW()
WHERE setting_key = 'delivery_charge_tier_1';

-- Tier 2: Orders ₹200-499
UPDATE public.app_settings
SET setting_value = '20', updated_at = NOW()
WHERE setting_key = 'delivery_charge_tier_2';

-- Tier 3: Orders ₹500-999
UPDATE public.app_settings
SET setting_value = '9', updated_at = NOW()
WHERE setting_key = 'delivery_charge_tier_3';

-- Tier 4: Orders ₹1000+ (Free)
UPDATE public.app_settings
SET setting_value = '0', updated_at = NOW()
WHERE setting_key = 'delivery_charge_tier_4';

-- Free delivery threshold
UPDATE public.app_settings
SET setting_value = '1000', updated_at = NOW()
WHERE setting_key = 'delivery_charge_free_threshold';

-- Verify all updates
SELECT 
  setting_key,
  setting_value,
  description,
  updated_at
FROM public.app_settings
WHERE setting_key LIKE 'delivery%'
ORDER BY setting_key;





