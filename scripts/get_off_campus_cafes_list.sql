-- Get list of off-campus cafes
SELECT name FROM public.cafes
WHERE is_active = true
  AND location_scope = 'off_campus'
ORDER BY name;
