-- February 2026 GST extraction bundle
-- Scope: Off-campus delivery orders only, completed status only.
-- Revenue basis for invoicing: commission/service amount only.

-- ----------------------------------------------------------------------
-- 0) Shared filter CTE (IST window, off-campus delivery, completed)
-- ----------------------------------------------------------------------
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
),
base_orders AS (
  SELECT
    o.id,
    o.cafe_id,
    c.name AS cafe_name,
    c.location_scope,
    c.gstin AS cafe_gstin,
    c.enable_gst AS cafe_enable_gst,
    c.gst_rate AS cafe_gst_rate,
    o.order_number,
    o.created_at,
    o.created_at AT TIME ZONE 'Asia/Kolkata' AS created_ist,
    o.completed_at,
    o.status,
    o.order_type,
    o.delivery_block::text AS delivery_block_text,
    o.payment_method,
    o.payment_status,
    o.customer_name,
    o.phone_number,
    COALESCE(o.total_amount, 0)::numeric(12,2) AS total_amount,
    COALESCE(o.original_total_amount, o.total_amount, 0)::numeric(12,2) AS original_total_amount,
    COALESCE(o.discount_amount, 0)::numeric(12,2) AS discount_amount,
    COALESCE(o.delivery_charge, 0)::numeric(12,2) AS delivery_charge,
    COALESCE(o.commission_amount, 0)::numeric(12,2) AS commission_amount
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  CROSS JOIN params p
  WHERE o.created_at >= p.month_start_utc
    AND o.created_at < p.month_end_utc
    AND o.status = 'completed'
    AND c.location_scope = 'off_campus'
    AND (
      o.order_type = 'delivery'
      OR o.delivery_block::text = 'OFF_CAMPUS'
    )
)
SELECT COUNT(*) AS filtered_order_count
FROM base_orders;

-- ----------------------------------------------------------------------
-- 1) Cafe-wise summary (core monthly invoicing base)
-- ----------------------------------------------------------------------
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
),
base_orders AS (
  SELECT
    o.id,
    o.cafe_id,
    c.name AS cafe_name,
    COALESCE(o.total_amount, 0)::numeric(12,2) AS total_amount,
    COALESCE(o.delivery_charge, 0)::numeric(12,2) AS delivery_charge,
    COALESCE(o.commission_amount, 0)::numeric(12,2) AS commission_amount
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  CROSS JOIN params p
  WHERE o.created_at >= p.month_start_utc
    AND o.created_at < p.month_end_utc
    AND o.status = 'completed'
    AND c.location_scope = 'off_campus'
    AND (
      o.order_type = 'delivery'
      OR o.delivery_block::text = 'OFF_CAMPUS'
    )
)
SELECT
  cafe_id,
  cafe_name,
  COUNT(*) AS delivery_orders,
  ROUND(SUM(total_amount), 2) AS delivery_gmv,
  ROUND(SUM(delivery_charge), 2) AS delivery_fee_collected,
  ROUND(SUM(commission_amount), 2) AS platform_earnings_from_delivery,
  ROUND(SUM(total_amount) - SUM(commission_amount), 2) AS payout_to_cafe
FROM base_orders
GROUP BY cafe_id, cafe_name
ORDER BY cafe_name;

-- ----------------------------------------------------------------------
-- 2) Line-item register (audit + accounting import base)
-- ----------------------------------------------------------------------
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
)
SELECT
  o.id AS order_id,
  o.order_number,
  o.created_at AT TIME ZONE 'Asia/Kolkata' AS order_created_ist,
  o.completed_at AT TIME ZONE 'Asia/Kolkata' AS order_completed_ist,
  c.id AS cafe_id,
  c.name AS cafe_name,
  c.gstin AS cafe_gstin,
  c.location_scope,
  o.status,
  o.order_type,
  o.delivery_block::text AS delivery_block,
  o.payment_method,
  o.payment_status,
  o.customer_name,
  COALESCE(o.original_total_amount, o.total_amount, 0)::numeric(12,2) AS original_total_amount,
  COALESCE(o.discount_amount, 0)::numeric(12,2) AS discount_amount,
  COALESCE(o.delivery_charge, 0)::numeric(12,2) AS delivery_charge,
  COALESCE(o.total_amount, 0)::numeric(12,2) AS final_total_amount,
  COALESCE(o.commission_amount, 0)::numeric(12,2) AS commission_taxable_value
FROM public.orders o
JOIN public.cafes c ON c.id = o.cafe_id
CROSS JOIN params p
WHERE o.created_at >= p.month_start_utc
  AND o.created_at < p.month_end_utc
  AND o.status = 'completed'
  AND c.location_scope = 'off_campus'
  AND (
    o.order_type = 'delivery'
    OR o.delivery_block::text = 'OFF_CAMPUS'
  )
ORDER BY c.name, o.created_at;

-- ----------------------------------------------------------------------
-- 3) Integrity checks
-- ----------------------------------------------------------------------

-- 3a) Null/zero commission counts in filtered dataset
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
),
base_orders AS (
  SELECT
    o.id,
    COALESCE(o.commission_amount, 0)::numeric(12,2) AS commission_amount
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  CROSS JOIN params p
  WHERE o.created_at >= p.month_start_utc
    AND o.created_at < p.month_end_utc
    AND o.status = 'completed'
    AND c.location_scope = 'off_campus'
    AND (
      o.order_type = 'delivery'
      OR o.delivery_block::text = 'OFF_CAMPUS'
    )
)
SELECT
  COUNT(*) AS total_filtered_orders,
  COUNT(*) FILTER (WHERE commission_amount = 0) AS zero_commission_orders
FROM base_orders;

-- 3b) Status mix sanity (in case filter is edited accidentally)
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
)
SELECT
  o.status,
  COUNT(*) AS status_count
FROM public.orders o
JOIN public.cafes c ON c.id = o.cafe_id
CROSS JOIN params p
WHERE o.created_at >= p.month_start_utc
  AND o.created_at < p.month_end_utc
  AND c.location_scope = 'off_campus'
  AND (
    o.order_type = 'delivery'
    OR o.delivery_block::text = 'OFF_CAMPUS'
  )
GROUP BY o.status
ORDER BY status_count DESC;

-- 3c) Duplicate order_number check inside filtered dataset
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc
),
base_orders AS (
  SELECT
    o.order_number
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  CROSS JOIN params p
  WHERE o.created_at >= p.month_start_utc
    AND o.created_at < p.month_end_utc
    AND o.status = 'completed'
    AND c.location_scope = 'off_campus'
    AND (
      o.order_type = 'delivery'
      OR o.delivery_block::text = 'OFF_CAMPUS'
    )
)
SELECT
  order_number,
  COUNT(*) AS duplicate_count
FROM base_orders
GROUP BY order_number
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC, order_number;

-- ----------------------------------------------------------------------
-- 4) Invoice-ready cafe summary with configurable GST mode
--    gst_mode: 'AUTO' | 'INTRA' | 'INTER'
--    AUTO keeps IGST columns 0 and lets accountant split later if needed.
-- ----------------------------------------------------------------------
WITH params AS (
  SELECT
    ('2026-02-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_start_utc,
    ('2026-03-01 00:00:00'::timestamp AT TIME ZONE 'Asia/Kolkata') AS month_end_utc,
    18.00::numeric(5,2) AS gst_rate_percent,
    'AUTO'::text AS gst_mode
),
commission_by_cafe AS (
  SELECT
    c.id AS cafe_id,
    c.name AS cafe_name,
    c.gstin AS cafe_gstin,
    COUNT(*) AS delivery_orders,
    ROUND(SUM(COALESCE(o.commission_amount, 0)), 2)::numeric(12,2) AS taxable_value
  FROM public.orders o
  JOIN public.cafes c ON c.id = o.cafe_id
  CROSS JOIN params p
  WHERE o.created_at >= p.month_start_utc
    AND o.created_at < p.month_end_utc
    AND o.status = 'completed'
    AND c.location_scope = 'off_campus'
    AND (
      o.order_type = 'delivery'
      OR o.delivery_block::text = 'OFF_CAMPUS'
    )
  GROUP BY c.id, c.name, c.gstin
),
calc AS (
  SELECT
    cb.cafe_id,
    cb.cafe_name,
    cb.cafe_gstin,
    cb.delivery_orders,
    cb.taxable_value,
    p.gst_rate_percent,
    p.gst_mode,
    ROUND((cb.taxable_value * p.gst_rate_percent) / 100.0, 2)::numeric(12,2) AS total_gst
  FROM commission_by_cafe cb
  CROSS JOIN params p
)
SELECT
  cafe_id,
  cafe_name,
  cafe_gstin,
  delivery_orders,
  taxable_value,
  gst_rate_percent,
  CASE
    WHEN gst_mode = 'INTRA' THEN ROUND(total_gst / 2.0, 2)::numeric(12,2)
    ELSE 0::numeric(12,2)
  END AS cgst_amount,
  CASE
    WHEN gst_mode = 'INTRA' THEN ROUND(total_gst / 2.0, 2)::numeric(12,2)
    ELSE 0::numeric(12,2)
  END AS sgst_amount,
  CASE
    WHEN gst_mode = 'INTER' THEN total_gst
    WHEN gst_mode = 'AUTO' THEN total_gst
    ELSE 0::numeric(12,2)
  END AS igst_amount,
  ROUND(taxable_value + total_gst, 2)::numeric(12,2) AS invoice_total,
  gst_mode
FROM calc
ORDER BY cafe_name;
