# Additional Disk I/O Optimizations Needed

## 📊 Current Status

### ✅ Already Fixed
1. **Real-time subscriptions** - 90%+ reduction (polling fallback)
2. **SWJ Event page** - Caching, debouncing, limits
3. **Cafe Dashboard** - Incremental updates, polling fallback
4. **Database indexes** - Optimization script available

### ⚠️ Still Needs Work

## 1. SELECT * Queries (84 instances found)

**Problem:** Using `SELECT *` fetches all columns, even when only a few are needed.

**Impact:** 
- Increases data transfer
- Slower queries
- More Disk I/O

**Solution:** Replace with specific column selections

**Examples to fix:**
```typescript
// ❌ BAD
.select('*')

// ✅ GOOD - Only select needed columns
.select('id, name, description, price, category, is_available')
```

**Files with SELECT * (51 files, 84 instances):**
- `src/pages/POSDashboard.tsx` (5 instances)
- `src/pages/CafeDashboard.tsx` (3 instances)
- `src/pages/MenuModern.tsx` (4 instances)
- `src/pages/OperationsDashboard.tsx` (3 instances)
- And 47 more files...

**Priority:** 🟡 Medium (will reduce Disk I/O by 10-20%)

## 2. Materialized View Not Being Used

**Problem:** Analytics queries still fetch from `orders` table instead of using `cafe_analytics_summary` materialized view.

**Solution:** Update analytics components to use materialized view

**Files to update:**
- `src/components/SuperAdminAnalytics.tsx`
- `src/pages/CafeDashboard.tsx` (fetchAnalytics function)
- Any other analytics components

**Example:**
```typescript
// ❌ BAD - Fetches from orders table
const { data } = await supabase
  .from('orders')
  .select('*')
  .eq('cafe_id', cafeId)
  .gte('created_at', startDate)
  .lte('created_at', endDate);

// ✅ GOOD - Uses materialized view
const { data } = await supabase
  .from('cafe_analytics_summary')
  .select('*')
  .eq('cafe_id', cafeId);
```

**Priority:** 🔴 High (will reduce Disk I/O by 30-40%)

## 3. Missing Query Limits

**Problem:** Some queries still don't have limits, especially in:
- `src/components/SuperAdminAnalytics.tsx` (mentioned in optimization script)
- Other analytics/reporting components

**Solution:** Add limits and date filtering

**Priority:** 🔴 High

## 4. Image URLs in Database Queries

### Do Images Affect Disk I/O?

**Short Answer:** **Minimally, but indirectly**

**Details:**
- ✅ **Images themselves:** Stored in ImageKit (external CDN), NOT in Supabase
- ⚠️ **Image URLs:** Stored in database (`cafes.image_url`, `menu_items.image_url`)
- ⚠️ **Impact:** If fetching image URLs frequently, it adds to query load

**Current Situation:**
- Images are served from ImageKit CDN (good!)
- Image URLs are stored in database (necessary)
- When fetching cafes/menu items, image URLs are included in SELECT queries

**Optimization Opportunities:**

1. **Don't fetch image URLs if not needed:**
   ```typescript
   // ❌ BAD - Fetches image_url even if not displaying images
   .select('id, name, description, image_url, ...')
   
   // ✅ GOOD - Only fetch if needed
   .select('id, name, description, ...') // Skip image_url if not needed
   ```

2. **Cache image URLs client-side:**
   - Image URLs don't change often
   - Can cache them in localStorage or React Query
   - Reduces database queries

3. **Lazy load images:**
   - Only fetch image URLs when component is visible
   - Use `loading="lazy"` on `<img>` tags

**Priority:** 🟢 Low (minimal impact, but easy to optimize)

## 5. Unused Indexes

**Problem:** Some indexes may be unused and taking up space.

**Solution:** Run this query to identify unused indexes:
```sql
SELECT schemaname, tablename, indexname, idx_scan, 
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes 
WHERE idx_scan = 0 
  AND schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;
```

**Priority:** 🟡 Medium

## 6. Archive Old Data

**Problem:** Old orders (90+ days) are still in main `orders` table.

**Solution:** Create archive table and move old data:
```sql
-- Create archive table
CREATE TABLE IF NOT EXISTS orders_archive (LIKE orders INCLUDING ALL);

-- Move old orders (run periodically)
INSERT INTO orders_archive 
SELECT * FROM orders 
WHERE created_at < NOW() - INTERVAL '90 days';

DELETE FROM orders 
WHERE created_at < NOW() - INTERVAL '90 days';
```

**Priority:** 🟡 Medium (reduces table size, faster queries)

## 7. Refresh Materialized View

**Problem:** Materialized view `cafe_analytics_summary` needs periodic refresh.

**Solution:** Set up automatic refresh:
```sql
-- Manual refresh
SELECT refresh_cafe_analytics();

-- Or set up cron job (if pg_cron extension enabled)
SELECT cron.schedule(
  'refresh-analytics',
  '0 2 * * *', -- Daily at 2 AM
  $$SELECT refresh_cafe_analytics();$$
);
```

**Priority:** 🔴 High (materialized view is useless if not refreshed)

## 8. Query Result Caching

**Problem:** Same queries executed multiple times without caching.

**Solution:** 
- Use React Query for client-side caching
- Cache cafe data for 5-10 minutes
- Cache menu items for 2-5 minutes

**Already implemented in some places, but can be expanded.**

**Priority:** 🟡 Medium

## Priority Action Plan

### Immediate (Do Today)
1. ✅ **Run database optimization script** (`scripts/optimize_disk_io_budget.sql`)
2. ✅ **Set up materialized view refresh** (daily cron job)
3. ✅ **Deploy real-time optimizations** (already done)

### This Week
4. **Update analytics to use materialized view**
   - `src/components/SuperAdminAnalytics.tsx`
   - `src/pages/CafeDashboard.tsx` (fetchAnalytics)

5. **Add limits to remaining queries**
   - Check `src/components/SuperAdminAnalytics.tsx`
   - Any other analytics/reporting components

### This Month
6. **Replace SELECT * with specific columns**
   - Start with high-traffic pages
   - `src/pages/POSDashboard.tsx`
   - `src/pages/CafeDashboard.tsx`
   - `src/pages/MenuModern.tsx`

7. **Archive old orders**
   - Create archive table
   - Move orders older than 90 days

8. **Remove unused indexes**
   - Run unused index query
   - Remove indexes with 0 scans

## Expected Impact

### After All Optimizations

- **Current Disk I/O:** ~85% (warning threshold)
- **After real-time fix:** ~60% (30% reduction)
- **After materialized views:** ~40% (20% more reduction)
- **After SELECT * fixes:** ~35% (5% more reduction)
- **After archiving:** ~30% (5% more reduction)

**Total expected reduction: 55-65%**

## Monitoring

### Check Progress

1. **Supabase Dashboard → Usage → Disk I/O**
   - Should decrease over time
   - Target: Below 50%

2. **Supabase Dashboard → Database → Query Performance**
   - Check for `realtime.list_changes` (should be minimal)
   - Check for slow queries (>100ms)
   - Check for queries without indexes

3. **Run check script:**
   ```sql
   -- Run: scripts/check_disk_io_usage.sql
   ```

## Summary: Images and Disk I/O

**Do images affect Disk I/O?**
- **Directly:** No (images are in ImageKit, not Supabase)
- **Indirectly:** Yes, but minimal (image URLs in database queries)

**Should you optimize images?**
- **Priority:** Low
- **Impact:** Minimal (maybe 1-2% reduction)
- **Effort:** Low (easy to implement)

**Focus on:**
1. Real-time subscriptions ✅ (done)
2. Materialized views 🔴 (high priority)
3. SELECT * queries 🟡 (medium priority)
4. Query limits 🔴 (high priority)
5. Images 🟢 (low priority)



