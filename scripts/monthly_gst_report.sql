-- =====================================================
-- MONTHLY GST REPORT — MODEL A: TECHNOLOGY PLATFORM
-- =====================================================
-- Plattr Technologies LLP (GSTIN: 06ABIFP4220G1ZH)
-- Food Club is a technology platform, NOT an e-commerce operator.
--
-- Two revenue streams:
--   1. B2B — Platform Commission: 10% of (food total - discounts - points) from off-campus cafes
--            → Invoiced to cafes with 18% GST. Reported in GSTR-1 B2B section.
--   2. B2C — Delivery Charges: ₹25 per order collected from CUSTOMERS (not cafes)
--            → NOT invoiced to cafes. Reported in GSTR-1 B2C aggregate section.
--
-- IMPORTANT: GHS (on-campus) cafes charge their OWN delivery fee (₹10).
--   Food Club does NOT keep GHS delivery charges. Food Club earns ZERO from GHS.
--   Only OFF-CAMPUS cafes' orders generate revenue for Food Club.
--
-- For your CA: This report generates data for GSTR-1 and GSTR-3B filing.
-- Replace dates below with your reporting period.
-- =====================================================

-- Set your reporting period
WITH params AS (
    SELECT
        '2026-02-01'::date AS start_date,
        '2026-02-28'::date AS end_date,
        '06ABIFP4220G1ZH'::text AS plattr_gstin
),

-- =====================================================
-- SECTION 1: PER-CAFE COMMISSION (B2B — invoiced to cafes)
-- =====================================================
-- Only off-campus cafes — Food Club earns nothing from GHS cafes.

completed_delivery_orders AS (
    SELECT
        o.id,
        o.cafe_id,
        o.order_number,
        o.total_amount,
        o.original_total_amount,
        o.discount_amount,
        o.points_redeemed,
        o.delivery_charge,
        o.commission_amount,
        o.payment_method,
        c.name AS cafe_name,
        c.gstin AS cafe_gstin,
        c.owner_name,
        c.owner_email,
        c.owner_phone,
        c.location_scope,
        -- Commission base = item total after all discounts and points
        GREATEST(
            (COALESCE(o.original_total_amount, o.total_amount, 0) 
             - COALESCE(o.discount_amount, 0) 
             - COALESCE(o.points_redeemed, 0)),
            0
        ) AS commission_base
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'completed'
      AND o.order_type = 'delivery'
      AND o.order_number NOT LIKE 'MO-%'  -- Exclude manual orders
      AND c.location_scope = 'off_campus'
      AND o.created_at >= (SELECT start_date FROM params)
      AND o.created_at < (SELECT end_date FROM params) + INTERVAL '1 day'
),

per_cafe_summary AS (
    SELECT
        cafe_id,
        cafe_name,
        cafe_gstin,
        owner_name,
        owner_email,
        owner_phone,
        COUNT(id) AS total_orders,
        
        -- Commission (10%) — this is what gets invoiced to the cafe
        SUM(commission_base) AS food_revenue_base,
        SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) AS commission_earned,
        
        -- Delivery charges (B2C — collected from customers, NOT invoiced to cafe)
        SUM(COALESCE(delivery_charge, 0)) AS delivery_charges_from_customers,
        
        -- Payment split (for settlement calculation)
        SUM(CASE WHEN payment_method IN ('razorpay', 'phonepe') THEN total_amount ELSE 0 END) AS online_collections,
        SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END) AS cod_collections
    FROM completed_delivery_orders
    GROUP BY cafe_id, cafe_name, cafe_gstin, owner_name, owner_email, owner_phone
)

-- Per-cafe B2B invoice data (commission + GST on commission ONLY)
SELECT
    cafe_name,
    COALESCE(cafe_gstin, 'Unregistered') AS cafe_gstin,
    owner_name,
    total_orders,
    
    -- Commission (B2B — invoiced to cafe)
    ROUND(food_revenue_base, 2) AS food_revenue_base,
    ROUND(commission_earned, 2) AS commission_amount,
    ROUND(commission_earned * 0.09, 2) AS cgst_on_commission,
    ROUND(commission_earned * 0.09, 2) AS sgst_on_commission,
    ROUND(commission_earned * 0.18, 2) AS total_gst_on_commission,
    
    -- Total cafe owes Food Club (commission + GST on commission)
    ROUND(commission_earned + (commission_earned * 0.18), 2) AS total_invoice_amount,
    
    -- Delivery charges (B2C — NOT on cafe invoice, but deducted in settlement)
    ROUND(delivery_charges_from_customers, 2) AS delivery_charges_b2c,
    
    -- Settlement: what Food Club owes the cafe
    -- Total collected - commission - GST on commission - delivery charges
    ROUND(
        (online_collections + cod_collections) 
        - commission_earned 
        - (commission_earned * 0.18) 
        - delivery_charges_from_customers,
    2) AS net_payable_to_cafe
FROM per_cafe_summary
WHERE commission_earned > 0
ORDER BY cafe_name;


-- =====================================================
-- SECTION 2: GRAND TOTALS FOR PLATTR (for GSTR-3B)
-- =====================================================
WITH params AS (
    SELECT
        '2026-02-01'::date AS start_date,
        '2026-02-28'::date AS end_date,
        '06ABIFP4220G1ZH'::text AS plattr_gstin
),
off_campus_delivery_orders AS (
    SELECT
        o.*,
        GREATEST(
            (COALESCE(o.original_total_amount, o.total_amount, 0) 
             - COALESCE(o.discount_amount, 0) 
             - COALESCE(o.points_redeemed, 0)),
            0
        ) AS commission_base
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'completed'
      AND o.order_type = 'delivery'
      AND o.order_number NOT LIKE 'MO-%'  -- Exclude manual orders
      AND c.location_scope = 'off_campus'
      AND o.created_at >= (SELECT start_date FROM params)
      AND o.created_at < (SELECT end_date FROM params) + INTERVAL '1 day'
)
SELECT
    (SELECT start_date FROM params) AS period_start,
    (SELECT end_date FROM params) AS period_end,
    (SELECT plattr_gstin FROM params) AS your_gstin,
    
    COUNT(*) AS total_off_campus_delivery_orders,
    
    -- ── B2B REVENUE: Commission (invoiced to cafes) ──
    ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))), 2) AS b2b_commission_earned,
    ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) * 0.09, 2) AS b2b_cgst_9_percent,
    ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) * 0.09, 2) AS b2b_sgst_9_percent,
    ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) * 0.18, 2) AS b2b_gst_total,
    
    -- ── B2C REVENUE: Delivery charges (collected from customers) ──
    ROUND(SUM(COALESCE(delivery_charge, 0)), 2) AS b2c_delivery_charges,
    ROUND(SUM(COALESCE(delivery_charge, 0)) * 0.09, 2) AS b2c_cgst_9_percent,
    ROUND(SUM(COALESCE(delivery_charge, 0)) * 0.09, 2) AS b2c_sgst_9_percent,
    ROUND(SUM(COALESCE(delivery_charge, 0)) * 0.18, 2) AS b2c_gst_total,
    
    -- ── COMBINED for GSTR-3B ──
    ROUND(
        SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2)))
        + SUM(COALESCE(delivery_charge, 0)),
    2) AS total_taxable_value,
    
    ROUND((
        SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2)))
        + SUM(COALESCE(delivery_charge, 0))
    ) * 0.09, 2) AS total_cgst,
    
    ROUND((
        SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2)))
        + SUM(COALESCE(delivery_charge, 0))
    ) * 0.09, 2) AS total_sgst,
    
    ROUND((
        SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2)))
        + SUM(COALESCE(delivery_charge, 0))
    ) * 0.18, 2) AS total_gst_payable,
    
    -- Collections
    ROUND(SUM(CASE WHEN payment_method IN ('razorpay', 'phonepe') THEN total_amount ELSE 0 END), 2) AS total_online_collections,
    ROUND(SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END), 2) AS total_cod_collections
    
FROM off_campus_delivery_orders;


-- =====================================================
-- SECTION 3: HSN-WISE SUMMARY (for GSTR-1)
-- =====================================================
-- B2B (commission) and B2C (delivery charges) shown SEPARATELY
WITH params AS (
    SELECT
        '2026-02-01'::date AS start_date,
        '2026-02-28'::date AS end_date
),
off_campus_delivery_orders AS (
    SELECT
        o.*,
        GREATEST(
            (COALESCE(o.original_total_amount, o.total_amount, 0) 
             - COALESCE(o.discount_amount, 0) 
             - COALESCE(o.points_redeemed, 0)),
            0
        ) AS commission_base
    FROM public.orders o
    JOIN public.cafes c ON o.cafe_id = c.id
    WHERE o.status = 'completed'
      AND o.order_type = 'delivery'
      AND o.order_number NOT LIKE 'MO-%'  -- Exclude manual orders
      AND c.location_scope = 'off_campus'
      AND o.created_at >= (SELECT start_date FROM params)
      AND o.created_at < (SELECT end_date FROM params) + INTERVAL '1 day'
)
-- Row 1: B2B Commission (invoiced to cafes)
-- Row 2: B2C Delivery Charges (collected from customers)
SELECT * FROM (
    SELECT
        '998319' AS hsn_code,
        'B2B — Platform Commission (invoiced to cafes)' AS description,
        '18%' AS gst_rate,
        ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))), 2) AS taxable_value,
        ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) * 0.09, 2) AS cgst,
        ROUND(SUM(COALESCE(commission_amount, ROUND(commission_base * 0.10, 2))) * 0.09, 2) AS sgst,
        0.00::NUMERIC AS igst,
        1 AS sort_order
    FROM off_campus_delivery_orders

    UNION ALL

    SELECT
        '996812' AS hsn_code,
        'B2C — Delivery Charges (collected from customers)' AS description,
        '18%' AS gst_rate,
        ROUND(SUM(COALESCE(delivery_charge, 0)), 2) AS taxable_value,
        ROUND(SUM(COALESCE(delivery_charge, 0)) * 0.09, 2) AS cgst,
        ROUND(SUM(COALESCE(delivery_charge, 0)) * 0.09, 2) AS sgst,
        0.00::NUMERIC AS igst,
        2 AS sort_order
    FROM off_campus_delivery_orders
) combined
ORDER BY sort_order;
