-- =====================================================
-- REFRESH CAFE ANALYTICS MATERIALIZED VIEW
-- =====================================================
-- Run this daily (or whenever you need fresh analytics data)
-- This refreshes the pre-computed analytics data
-- =====================================================

-- Refresh the materialized view
SELECT refresh_cafe_analytics();

-- Verify the refresh worked
SELECT 
    cafe_name,
    orders_today,
    orders_week,
    orders_month,
    revenue_today,
    revenue_week,
    revenue_month,
    pending_orders
FROM cafe_analytics_summary
ORDER BY orders_today DESC
LIMIT 10;

SELECT '✅ Materialized view refreshed successfully!' as status;

