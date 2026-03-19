-- Make GST Optional Until License is Obtained
-- This script adds configuration to make GST optional in the system

-- Add GST configuration to cafes table
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS gstin TEXT,
ADD COLUMN IF NOT EXISTS enable_gst BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS gst_rate DECIMAL(5,2) DEFAULT 5.00;

COMMENT ON COLUMN public.cafes.gstin IS 'GST Identification Number (GSTIN) - Leave NULL until license obtained';
COMMENT ON COLUMN public.cafes.enable_gst IS 'Whether to apply GST for this cafe - Set to true only after GST registration';
COMMENT ON COLUMN public.cafes.gst_rate IS 'GST rate percentage (default 5% = 2.5% CGST + 2.5% SGST)';

-- Add platform-level GST configuration (for your business)
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT now(),
    updated_by UUID REFERENCES public.profiles(id)
);

-- Insert platform GST settings (set to NULL until license obtained)
INSERT INTO public.platform_settings (setting_key, setting_value, description)
VALUES 
    ('platform_gstin', NULL, 'Platform GSTIN - Set after GST registration'),
    ('platform_enable_gst', 'false', 'Enable GST for platform - Set to true after GST registration'),
    ('platform_gst_rate', '5.00', 'Platform GST rate (5% = 2.5% CGST + 2.5% SGST)')
ON CONFLICT (setting_key) DO NOTHING;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_cafes_enable_gst ON public.cafes(enable_gst);
CREATE INDEX IF NOT EXISTS idx_platform_settings_key ON public.platform_settings(setting_key);

SELECT '✅ GST configuration added. Set enable_gst = true and gstin after obtaining license.' as status;



