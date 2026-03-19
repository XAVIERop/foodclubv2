-- Create delivery charges settings table
-- This allows managing delivery charges via SQL queries

-- Create app_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to read settings
CREATE POLICY "Anyone can read app settings"
  ON public.app_settings
  FOR SELECT
  USING (true);

-- Create policy for authenticated admin users to update settings
CREATE POLICY "Admins can update app settings"
  ON public.app_settings
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

-- Create policy for authenticated admin users to insert settings
CREATE POLICY "Admins can insert app settings"
  ON public.app_settings
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.user_type IN ('super_admin', 'admin')
    )
  );

-- Insert default delivery charge setting
INSERT INTO public.app_settings (setting_key, setting_value, description)
VALUES ('delivery_charge', '10', 'Base delivery charge in rupees')
ON CONFLICT (setting_key) DO NOTHING;

-- Insert delivery charge tiers (for future use)
INSERT INTO public.app_settings (setting_key, setting_value, description)
VALUES 
  ('delivery_charge_tier_1', '30', 'Delivery charge for orders below ₹200'),
  ('delivery_charge_tier_2', '20', 'Delivery charge for orders ₹200-499'),
  ('delivery_charge_tier_3', '9', 'Delivery charge for orders ₹500-999'),
  ('delivery_charge_tier_4', '0', 'Delivery charge for orders ₹1000+ (free)'),
  ('delivery_charge_free_threshold', '1000', 'Order amount above which delivery is free')
ON CONFLICT (setting_key) DO NOTHING;

-- Function to get delivery charge setting
CREATE OR REPLACE FUNCTION get_delivery_charge()
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_charge NUMERIC;
BEGIN
  SELECT setting_value::NUMERIC INTO v_charge
  FROM public.app_settings
  WHERE setting_key = 'delivery_charge'
  LIMIT 1;
  
  RETURN COALESCE(v_charge, 10); -- Default to 10 if not found
END;
$$;

-- Function to update delivery charge
CREATE OR REPLACE FUNCTION update_delivery_charge(p_new_charge NUMERIC)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.app_settings
  SET 
    setting_value = p_new_charge::TEXT,
    updated_at = NOW()
  WHERE setting_key = 'delivery_charge';
  
  IF NOT FOUND THEN
    INSERT INTO public.app_settings (setting_key, setting_value, description)
    VALUES ('delivery_charge', p_new_charge::TEXT, 'Base delivery charge in rupees');
  END IF;
  
  RETURN TRUE;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_delivery_charge() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION update_delivery_charge(NUMERIC) TO authenticated;

-- Verification query
SELECT 
  setting_key,
  setting_value,
  description,
  updated_at
FROM public.app_settings
WHERE setting_key LIKE 'delivery%'
ORDER BY setting_key;





