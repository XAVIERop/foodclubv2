# Monitoring Disk I/O Usage

## Current Status

After running the optimization script, it takes **24-48 hours** for the warning to disappear. This is normal because:

1. **Supabase calculates Disk I/O over a rolling period** - not just the last hour
2. **The warning threshold is based on average usage** - needs time to decrease
3. **Indexes need to be used** - queries must run to benefit from new indexes

## What to Monitor

### 1. Check Disk I/O Usage Daily

Go to: **Supabase Dashboard → Settings → Usage → Disk I/O**

Look for:
- **Trend**: Is it going down? (should decrease over time)
- **Current usage**: Should be below 80% after optimizations
- **Peak times**: When is usage highest?

### 2. Check Query Performance

Go to: **Supabase Dashboard → Database → Query Performance**

Look for:
- **Slow queries** (>100ms) - these need optimization
- **Queries without indexes** - should use the new indexes we created
- **Most frequent queries** - these might need caching

### 3. Monitor Request Count

From your dashboard:
- **Database Requests**: 156,952 in 24 hours
- This is high but should decrease as optimizations take effect

## Expected Timeline

- **0-2 hours**: Indexes are created and ready
- **2-24 hours**: Queries start using indexes, Disk I/O begins to decrease
- **24-48 hours**: Warning should disappear as usage normalizes

## If Warning Persists After 48 Hours

1. **Check for other heavy queries**:
   ```sql
   -- Run in Supabase SQL Editor
   SELECT 
     query,
     calls,
     total_time,
     mean_time
   FROM pg_stat_statements
   ORDER BY total_time DESC
   LIMIT 20;
   ```

2. **Check materialized view usage**:
   ```sql
   -- Verify analytics are using the materialized view
   SELECT * FROM cafe_analytics_summary LIMIT 5;
   ```

3. **Consider additional optimizations**:
   - Reduce auto-refresh intervals
   - Add more caching
   - Archive old orders

## Quick Health Check

Run this query to see current database size and activity:

```sql
-- Database size and activity
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
  n_tup_ins as inserts,
  n_tup_upd as updates,
  n_tup_del as deletes
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 10;
```

## Success Indicators

✅ **Warning disappears** within 48 hours
✅ **Query times improve** (check Query Performance dashboard)
✅ **Request count stabilizes** or decreases
✅ **No performance degradation** in app functionality

---

**Remember**: The optimizations are working, but Supabase needs time to recalculate the rolling average. Be patient and monitor daily!

