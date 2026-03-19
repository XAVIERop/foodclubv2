-- =====================================================
-- Check Banna's Chowki Printer Configuration
-- =====================================================
-- This script checks the current printer configuration for Banna's Chowki

SELECT 
    c.id AS cafe_id,
    c.name AS cafe_name,
    c.slug,
    cpc.id AS config_id,
    cpc.printer_name,
    cpc.printnode_printer_id,
    cpc.printer_type,
    cpc.connection_type,
    cpc.is_active,
    cpc.is_default,
    cpc.created_at,
    cpc.updated_at
FROM public.cafes c
LEFT JOIN public.cafe_printer_configs cpc ON c.id = cpc.cafe_id
WHERE LOWER(c.name) LIKE '%banna%chowki%'
   OR LOWER(c.name) LIKE '%bannas%chowki%'
   OR c.slug = 'bannas-chowki'
ORDER BY cpc.is_default DESC, cpc.created_at DESC;











