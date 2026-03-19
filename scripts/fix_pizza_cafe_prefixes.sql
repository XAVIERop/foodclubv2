-- Fix duplicate order number prefixes for Pizza Bakers and Pizza Picasso
-- Both cafes were getting "PIZ" prefix, causing duplicate order numbers
-- This script updates get_cafe_prefix to assign unique prefixes

CREATE OR REPLACE FUNCTION public.get_cafe_prefix(cafe_name TEXT)
RETURNS TEXT AS $$
BEGIN
  -- Convert cafe name to uppercase and extract prefix
  CASE 
    WHEN UPPER(cafe_name) LIKE '%CHATKARA%' THEN RETURN 'CHA';
    WHEN UPPER(cafe_name) LIKE '%FOOD COURT%' THEN RETURN 'FOO';
    WHEN UPPER(cafe_name) LIKE '%COOK HOUSE%' THEN RETURN 'CH';
    WHEN UPPER(cafe_name) LIKE '%MOMO%' THEN RETURN 'MOM';
    WHEN UPPER(cafe_name) LIKE '%GOBBLERS%' THEN RETURN 'GOB';
    WHEN UPPER(cafe_name) LIKE '%KRISPP%' THEN RETURN 'KRI';
    WHEN UPPER(cafe_name) LIKE '%TATA%' OR UPPER(cafe_name) LIKE '%MYBRISTO%' THEN RETURN 'TAT';
    WHEN UPPER(cafe_name) LIKE '%BANNA%' OR UPPER(cafe_name) LIKE '%CHOWKI%' THEN RETURN 'BAN';
    -- Fix: Pizza Bakers and Pizza Picasso need unique prefixes
    WHEN UPPER(cafe_name) LIKE '%PIZZA BAKERS%' OR UPPER(cafe_name) LIKE '%PIZZABAKERS%' THEN RETURN 'PBA';
    WHEN UPPER(cafe_name) LIKE '%PIZZA PICASSO%' OR UPPER(cafe_name) LIKE '%PIZZAPICASSO%' THEN RETURN 'PPI';
    ELSE 
      -- Default: Take first 3 letters of cafe name
      RETURN UPPER(SUBSTR(REPLACE(cafe_name, ' ', ''), 1, 3));
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Test the function to verify it works
SELECT 
  'Pizza Bakers' as cafe_name,
  public.get_cafe_prefix('Pizza Bakers') as prefix,
  'PBA' as expected;

SELECT 
  'Pizza Picasso' as cafe_name,
  public.get_cafe_prefix('Pizza Picasso') as prefix,
  'PPI' as expected;

-- Show current orders with PIZ prefix to identify which cafe they belong to
SELECT 
  o.order_number,
  o.created_at,
  c.name as cafe_name,
  public.get_cafe_prefix(c.name) as new_prefix
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.order_number LIKE 'PIZ%'
ORDER BY o.created_at DESC
LIMIT 10;

-- Success message
SELECT 'Cafe prefix function updated! Pizza Bakers = PBA, Pizza Picasso = PPI' as status;


