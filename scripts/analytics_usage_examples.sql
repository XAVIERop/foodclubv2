-- =====================================================
-- 📊 ANALYTICS USAGE EXAMPLES
-- =====================================================
-- Examples of how to use the comprehensive analytics function
-- =====================================================

-- Example 1: Get analytics for last 30 days (all cafes)
SELECT * FROM get_comprehensive_analytics(
    NOW() - INTERVAL '30 days',
    NOW(),
    NULL
);

-- Example 2: Get analytics for a specific cafe (last 7 days)
SELECT * FROM get_comprehensive_analytics(
    NOW() - INTERVAL '7 days',
    NOW(),
    'your-cafe-uuid-here'::UUID
);

-- Example 3: Get analytics for this month
SELECT * FROM get_comprehensive_analytics(
    DATE_TRUNC('month', NOW()),
    NOW(),
    NULL
);

-- Example 4: Get analytics for a specific date range
SELECT * FROM get_comprehensive_analytics(
    '2025-01-01'::TIMESTAMPTZ,
    '2025-01-31'::TIMESTAMPTZ,
    NULL
);

-- Example 5: Get analytics for today only
SELECT * FROM get_comprehensive_analytics(
    DATE_TRUNC('day', NOW()),
    NOW(),
    NULL
);

-- Example 6: Extract specific metrics from the result
SELECT 
    (result->'overall_metrics'->>'total_orders')::INTEGER as total_orders,
    (result->'overall_metrics'->>'total_revenue')::DECIMAL as total_revenue,
    (result->'overall_metrics'->>'total_customers')::INTEGER as total_customers,
    (result->'overall_metrics'->>'average_order_value')::DECIMAL as avg_order_value
FROM (
    SELECT get_comprehensive_analytics(
        NOW() - INTERVAL '30 days',
        NOW(),
        NULL
    ) as result
) analytics;

-- Example 7: Get top selling items
SELECT 
    json_array_elements(result->'top_selling_items') as item
FROM (
    SELECT get_comprehensive_analytics(
        NOW() - INTERVAL '30 days',
        NOW(),
        NULL
    ) as result
) analytics
ORDER BY (item->>'total_revenue')::DECIMAL DESC;

-- Example 8: Get revenue by day
SELECT 
    json_array_elements(result->'revenue_by_day') as daily_revenue
FROM (
    SELECT get_comprehensive_analytics(
        NOW() - INTERVAL '30 days',
        NOW(),
        NULL
    ) as result
) analytics
ORDER BY (daily_revenue->>'date');

-- Example 9: Get growth metrics
SELECT 
    result->'growth_metrics' as growth
FROM (
    SELECT get_comprehensive_analytics(
        NOW() - INTERVAL '30 days',
        NOW(),
        NULL
    ) as result
) analytics;

-- Example 10: Get orders by status breakdown
SELECT 
    json_array_elements(result->'orders_by_status') as status_breakdown
FROM (
    SELECT get_comprehensive_analytics(
        NOW() - INTERVAL '30 days',
        NOW(),
        NULL
    ) as result
) analytics;


