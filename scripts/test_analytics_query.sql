-- =====================================================
-- 🧪 TEST ANALYTICS QUERY
-- =====================================================
-- Quick queries to test the comprehensive analytics function
-- Run these in Supabase SQL Editor
-- =====================================================

-- Test 1: Get analytics for last 30 days (all cafes)
SELECT * FROM get_comprehensive_analytics();

-- Test 2: Get analytics for last 7 days (all cafes)
SELECT * FROM get_comprehensive_analytics(
    NOW() - INTERVAL '7 days',
    NOW(),
    NULL
);

-- Test 3: Get analytics for today only
SELECT * FROM get_comprehensive_analytics(
    DATE_TRUNC('day', NOW()),
    NOW(),
    NULL
);

-- Test 4: Get analytics for this month
SELECT * FROM get_comprehensive_analytics(
    DATE_TRUNC('month', NOW()),
    NOW(),
    NULL
);

-- Test 5: Get analytics for a specific cafe (replace 'YOUR_CAFE_ID' with actual UUID)
-- First, get a cafe ID:
SELECT id, name FROM public.cafes LIMIT 5;

-- Then use one of the IDs:
-- SELECT * FROM get_comprehensive_analytics(
--     NOW() - INTERVAL '30 days',
--     NOW(),
--     'YOUR_CAFE_ID_HERE'::UUID
-- );

-- =====================================================
-- EXTRACT SPECIFIC METRICS
-- =====================================================

-- Get just overall metrics
SELECT 
    result->'overall_metrics' as overall_metrics
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get total orders and revenue
SELECT 
    (result->'overall_metrics'->>'total_orders')::INTEGER as total_orders,
    (result->'overall_metrics'->>'total_revenue')::DECIMAL as total_revenue,
    (result->'overall_metrics'->>'total_customers')::INTEGER as total_customers,
    (result->'overall_metrics'->>'average_order_value')::DECIMAL as avg_order_value,
    (result->'overall_metrics'->>'completion_rate')::DECIMAL as completion_rate
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get orders by status
SELECT 
    json_array_elements(result->'orders_by_status') as status_breakdown
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get top 5 selling items
SELECT 
    json_array_elements(result->'top_selling_items') as item
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics
LIMIT 5;

-- Get top 5 customers
SELECT 
    json_array_elements(result->'top_customers') as customer
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics
LIMIT 5;

-- Get revenue by day
SELECT 
    json_array_elements(result->'revenue_by_day') as daily_revenue
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get growth metrics
SELECT 
    result->'growth_metrics' as growth
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get offer usage
SELECT 
    result->'offer_usage' as offer_usage
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get revenue by cafe
SELECT 
    json_array_elements(result->'revenue_by_cafe') as cafe_revenue
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get orders by payment method
SELECT 
    json_array_elements(result->'orders_by_payment_method') as payment_method
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get orders by order type
SELECT 
    json_array_elements(result->'orders_by_order_type') as order_type
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics;

-- Get revenue by hour (peak hours)
SELECT 
    json_array_elements(result->'revenue_by_hour') as hourly_revenue
FROM (
    SELECT get_comprehensive_analytics() as result
) analytics
ORDER BY (hourly_revenue->>'total_revenue')::DECIMAL DESC;


