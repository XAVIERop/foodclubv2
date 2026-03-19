-- =====================================================
-- DISK I/O BUDGET OPTIMIZATION
-- =====================================================
-- This script optimizes queries and adds missing indexes
-- to reduce Disk I/O usage and prevent budget depletion
-- =====================================================

-- 1. ADD MISSING CRITICAL INDEXES
-- =====================================================

-- Orders table - Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_orders_cafe_created_status 
ON public.orders(cafe_id, created_at DESC, status);

CREATE INDEX IF NOT EXISTS idx_orders_user_created_status 
ON public.orders(user_id, created_at DESC, status);

CREATE INDEX IF NOT EXISTS idx_orders_status_created_at 
ON public.orders(status, created_at DESC) 
WHERE status IN ('received', 'confirmed', 'preparing', 'on_the_way', 'completed');

-- Date range queries (very common in analytics)
CREATE INDEX IF NOT EXISTS idx_orders_created_at_cafe 
ON public.orders(created_at DESC, cafe_id);

-- Order items - optimize joins
CREATE INDEX IF NOT EXISTS idx_order_items_order_menu 
ON public.order_items(order_id, menu_item_id);

-- Menu items - optimize category and availability queries
CREATE INDEX IF NOT EXISTS idx_menu_items_cafe_category_available 
ON public.menu_items(cafe_id, category, is_available) 
WHERE is_available = true;

-- Profiles - optimize user lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email_lower 
ON public.profiles(LOWER(email));

-- Cafe staff - optimize owner lookups
CREATE INDEX IF NOT EXISTS idx_cafe_staff_cafe_user_active 
ON public.cafe_staff(cafe_id, user_id, is_active) 
WHERE is_active = true;

-- 2. ANALYZE TABLES FOR BETTER QUERY PLANNING
-- =====================================================
ANALYZE public.orders;
ANALYZE public.order_items;
ANALYZE public.menu_items;
ANALYZE public.cafes;
ANALYZE public.profiles;
ANALYZE public.cafe_staff;

-- 3. CHECK FOR UNUSED INDEXES (can be removed to save I/O)
-- =====================================================
-- Run this query separately to identify unused indexes:
-- SELECT schemaname, tablename, indexname, idx_scan 
-- FROM pg_stat_user_indexes 
-- WHERE idx_scan = 0 AND schemaname = 'public'
-- ORDER BY pg_relation_size(indexrelid) DESC;

-- 4. CREATE MATERIALIZED VIEW FOR ANALYTICS (Reduces I/O)
-- =====================================================
-- This pre-aggregates common analytics queries
DROP MATERIALIZED VIEW IF EXISTS cafe_analytics_summary;

CREATE MATERIALIZED VIEW cafe_analytics_summary AS
SELECT 
    c.id as cafe_id,
    c.name as cafe_name,
    COUNT(o.id) FILTER (WHERE o.created_at >= CURRENT_DATE - INTERVAL '1 day') as orders_today,
    COUNT(o.id) FILTER (WHERE o.created_at >= CURRENT_DATE - INTERVAL '7 days') as orders_week,
    COUNT(o.id) FILTER (WHERE o.created_at >= CURRENT_DATE - INTERVAL '30 days') as orders_month,
    COALESCE(SUM(o.total_amount) FILTER (WHERE o.status = 'completed' AND o.created_at >= CURRENT_DATE - INTERVAL '1 day'), 0) as revenue_today,
    COALESCE(SUM(o.total_amount) FILTER (WHERE o.status = 'completed' AND o.created_at >= CURRENT_DATE - INTERVAL '7 days'), 0) as revenue_week,
    COALESCE(SUM(o.total_amount) FILTER (WHERE o.status = 'completed' AND o.created_at >= CURRENT_DATE - INTERVAL '30 days'), 0) as revenue_month,
    COUNT(o.id) FILTER (WHERE o.status IN ('received', 'confirmed', 'preparing', 'ready', 'on_the_way')) as pending_orders
FROM public.cafes c
LEFT JOIN public.orders o ON c.id = o.cafe_id
GROUP BY c.id, c.name;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cafe_analytics_cafe_id 
ON cafe_analytics_summary(cafe_id);

-- 5. REFRESH FUNCTION FOR MATERIALIZED VIEW
-- =====================================================
CREATE OR REPLACE FUNCTION refresh_cafe_analytics()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY cafe_analytics_summary;
END;
$$ LANGUAGE plpgsql;

-- 6. RECOMMENDATIONS FOR CODE CHANGES
-- =====================================================
-- The following queries should be optimized in code:
-- 
-- 1. SuperAdminAnalytics.tsx - Line 197: .limit(50000) 
--    → Should use date filtering FIRST, then limit
--    → Consider using materialized view instead
--
-- 2. POSDashboard.tsx - Line 402: Fetching all orders without pagination
--    → Should add .limit() and pagination
--    → Use date filtering to reduce dataset
--
-- 3. Real-time subscriptions - Multiple subscriptions per cafe
--    → Consider consolidating subscriptions
--    → Use filters to reduce data transfer

SELECT '✅ Disk I/O optimization indexes and views created!' as status;
SELECT '⚠️  Next steps: Refresh materialized view periodically using: SELECT refresh_cafe_analytics();' as recommendation;

