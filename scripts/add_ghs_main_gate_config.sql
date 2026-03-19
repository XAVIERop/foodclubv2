-- =====================================================
-- ADD GHS MAIN GATE CONFIGURATION
-- =====================================================
-- This script adds GHS Main Gate coordinates to system
-- All GHS orders will be delivered to this location
-- =====================================================

-- Create system configuration table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.system_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add GHS Main Gate coordinates
INSERT INTO public.system_config (key, value, description)
VALUES (
  'ghs_main_gate',
  jsonb_build_object(
    'latitude', 26.8445,
    'longitude', 75.5670,
    'name', 'MUJ Main Gate',
    'address', 'Main Gate, Manipal University Jaipur, Jaipur-Ajmer Expressway'
  ),
  'GHS Main Gate coordinates - All GHS orders are delivered here'
)
ON CONFLICT (key) DO UPDATE
SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = now();

-- Create function to get GHS Main Gate coordinates
CREATE OR REPLACE FUNCTION get_ghs_main_gate_coords()
RETURNS JSON
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  v_config JSONB;
BEGIN
  SELECT value INTO v_config
  FROM public.system_config
  WHERE key = 'ghs_main_gate';
  
  IF v_config IS NULL THEN
    -- Default coordinates if config not found
    RETURN json_build_object(
      'latitude', 26.8445,
      'longitude', 75.5670,
      'name', 'MUJ Main Gate'
    );
  END IF;
  
  RETURN v_config::JSON;
END;
$$;

GRANT EXECUTE ON FUNCTION get_ghs_main_gate_coords() TO authenticated, anon;

SELECT '✅ GHS Main Gate configuration added!' as status;
SELECT '📍 Coordinates: 26.8445, 75.5670 (MUJ Main Gate)' as location;


