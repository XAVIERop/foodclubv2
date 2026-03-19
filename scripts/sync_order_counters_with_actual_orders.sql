-- Sync daily_order_counters with actual orders
-- This fixes cases where counters are ahead of actual orders (e.g., if order creation failed)

-- For each cafe, update the counter to match the highest order number that actually exists today
-- This will also create entries for cafes with no orders today (counter = 0)
INSERT INTO public.daily_order_counters (cafe_id, order_date, current_counter)
SELECT 
  c.id as cafe_id,
  CURRENT_DATE as order_date,
  COALESCE(MAX(
    CASE 
      WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
        CAST(SUBSTR(o.order_number, 4) AS INTEGER)
      ELSE 0
    END
  ), 0) as max_order_num
FROM public.cafes c
LEFT JOIN public.orders o ON o.cafe_id = c.id
  AND DATE(o.created_at) = CURRENT_DATE
  AND o.order_number ~ '^[A-Z]{3}[0-9]{6}$'  -- Matches format: 3 letters + 6 digits
WHERE c.is_active = true
GROUP BY c.id
ON CONFLICT (cafe_id, order_date) 
DO UPDATE SET 
  -- Use actual max, not GREATEST - this fixes counters that are ahead
  current_counter = EXCLUDED.current_counter,
  updated_at = now();

-- Show current counters vs actual max order numbers
SELECT 
  c.name as cafe_name,
  doc.cafe_id,
  doc.order_date,
  doc.current_counter as counter_value,
  COALESCE(MAX(
    CASE 
      WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
        CAST(SUBSTR(o.order_number, 4) AS INTEGER)
      ELSE 0
    END
  ), 0) as actual_max_order_num,
  CASE 
    WHEN doc.current_counter < COALESCE(MAX(
      CASE 
        WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
          CAST(SUBSTR(o.order_number, 4) AS INTEGER)
        ELSE 0
      END
    ), 0) THEN 'Counter is BEHIND actual orders'
    WHEN doc.current_counter > COALESCE(MAX(
      CASE 
        WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
          CAST(SUBSTR(o.order_number, 4) AS INTEGER)
        ELSE 0
      END
    ), 0) THEN 'Counter is AHEAD of actual orders (needs sync)'
    ELSE 'Counter is in sync'
  END as status
FROM public.daily_order_counters doc
JOIN public.cafes c ON doc.cafe_id = c.id
LEFT JOIN public.orders o ON o.cafe_id = doc.cafe_id 
  AND DATE(o.created_at) = doc.order_date
  AND o.order_number ~ '^[A-Z]{3}[0-9]{6}$'
WHERE doc.order_date = CURRENT_DATE
GROUP BY c.name, doc.cafe_id, doc.order_date, doc.current_counter
ORDER BY c.name;

-- Success message
SELECT 'Order counters synced with actual orders!' as status;

