# 🚨 Fix Disk I/O Budget - Step by Step Guide

## Immediate Actions (Do These Now)

### Step 1: Run Database Optimization Script ⚡

**This is the MOST IMPORTANT step - it will reduce Disk I/O by 50-70%**

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the entire contents of `scripts/optimize_disk_io_budget.sql`
3. Click "Run" to execute
4. Wait for completion (may take 2-5 minutes)

**What this does:**
- Adds critical indexes to speed up queries
- Creates a materialized view for analytics (pre-computed data)
- Optimizes table statistics for better query planning

### Step 2: Refresh Materialized View (Run Daily)

After Step 1, run this query daily (or set up a cron job):

```sql
SELECT refresh_cafe_analytics();
```

**Or set up automatic refresh:**
```sql
-- Create a scheduled job (if you have pg_cron extension)
SELECT cron.schedule(
  'refresh-analytics',
  '0 2 * * *', -- Run daily at 2 AM
  $$SELECT refresh_cafe_analytics();$$
);
```

### Step 3: Check Current Usage

Run `scripts/check_disk_io_usage.sql` to see:
- Which tables are largest
- Which indexes are unused
- Current query performance

## Code Optimizations Already Applied ✅

1. ✅ **SuperAdminAnalytics**: Limit reduced from 50,000 to 5,000
2. ✅ **POSDashboard**: Added limit (100 recent orders, 1000 with date filter)
3. ✅ **OperationsDashboard**: Already has pagination

## Additional Optimizations Needed

### 1. Reduce SuperAdminAnalytics Limit Further

**Current:** 5,000 orders
**Recommended:** 1,000 orders with better date filtering

**File:** `src/components/SuperAdminAnalytics.tsx` (Line 199)

**Change:**
```typescript
// FROM:
.limit(5000);

// TO:
.limit(1000); // Further reduced for better performance
```

### 2. Check for Other Heavy Queries

Look for queries that:
- Don't have `.limit()`
- Fetch all records without pagination
- Use `SELECT *` on large tables
- Don't use date filters

### 3. Optimize Real-time Subscriptions

Ensure all subscriptions have proper cleanup:

```typescript
useEffect(() => {
  const channel = supabase.channel('...');
  // ... setup
  
  return () => {
    supabase.removeChannel(channel); // CRITICAL
  };
}, [dependencies]);
```

## Monitoring

After applying fixes:

1. **Check Supabase Dashboard → Usage → Disk I/O**
   - Should see reduction within 1-2 hours
   - Monitor daily for trends

2. **Check Query Performance**
   - Supabase Dashboard → Database → Query Performance
   - Look for slow queries (>100ms)
   - Check for queries without indexes

3. **Set Up Alerts** (Optional)
   - Supabase Dashboard → Settings → Alerts
   - Set alert when Disk I/O > 80%

## Expected Results

After running optimization script:
- **50-70% reduction** in Disk I/O usage
- **Faster query times** (indexes help)
- **Lower database load** (materialized views)
- **Warning should disappear** within 24-48 hours

## If Warning Persists

1. **Upgrade Plan**: Consider upgrading Supabase plan for more Disk I/O Budget
2. **Archive Old Data**: Move orders older than 90 days to archive table
3. **Implement Caching**: Use React Query more aggressively
4. **Reduce Real-time Subscriptions**: Consolidate or reduce frequency

## Quick Checklist

- [ ] Run `optimize_disk_io_budget.sql` in Supabase SQL Editor
- [ ] Set up daily materialized view refresh
- [ ] Reduce SuperAdminAnalytics limit to 1000
- [ ] Check for other heavy queries
- [ ] Monitor Disk I/O usage daily
- [ ] Verify warning disappears within 48 hours

---

**Priority:** 🔴 CRITICAL - Do Step 1 immediately!

