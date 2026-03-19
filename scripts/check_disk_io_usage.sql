-- =====================================================
-- CHECK DISK I/O USAGE AND IDENTIFY ISSUES
-- =====================================================
-- Run this to identify what's causing high Disk I/O
-- =====================================================

-- 1. Check table sizes (larger tables = more I/O)
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
    pg_total_relation_size(schemaname||'.'||tablename) AS size_bytes
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 10;

-- 2. Check index sizes (too many/large indexes = more I/O)
SELECT
    schemaname,
    relname as tablename,
    indexrelname as indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS index_size,
    idx_scan as times_used,
    CASE 
        WHEN idx_scan = 0 THEN 'UNUSED - Consider removing'
        WHEN idx_scan < 10 THEN 'RARELY USED'
        ELSE 'ACTIVE'
    END as status
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 20;

-- 3. Check slow queries (queries taking > 1 second)
SELECT 
    query,
    calls,
    total_exec_time,
    mean_exec_time,
    max_exec_time,
    (total_exec_time / 1000 / 60) as total_minutes
FROM pg_stat_statements
WHERE mean_exec_time > 1000  -- > 1 second
    AND query NOT LIKE '%pg_stat%'
ORDER BY total_exec_time DESC
LIMIT 10;

-- 4. Check most frequently executed queries
SELECT 
    LEFT(query, 100) as query_preview,
    calls,
    total_exec_time,
    mean_exec_time,
    (total_exec_time / calls) as avg_time_per_call
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat%'
ORDER BY calls DESC
LIMIT 10;

-- 5. Check orders table statistics
SELECT 
    COUNT(*) as total_orders,
    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '1 day') as orders_today,
    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as orders_week,
    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as orders_month,
    COUNT(*) FILTER (WHERE status NOT IN ('completed', 'cancelled')) as active_orders
FROM public.orders;

-- 6. Check for missing indexes on foreign keys
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    CASE 
        WHEN idx.indexname IS NULL THEN 'MISSING INDEX'
        ELSE 'HAS INDEX'
    END as index_status
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
LEFT JOIN pg_indexes idx 
    ON idx.tablename = tc.table_name 
    AND idx.indexdef LIKE '%' || kcu.column_name || '%'
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_schema = 'public'
    AND idx.indexname IS NULL;

SELECT '✅ Disk I/O usage check completed!' as status;

