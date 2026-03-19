# Disk I/O Budget Optimization Guide

## 🚨 Immediate Actions Required

Your Supabase project is about to deplete its Disk I/O Budget. Follow these steps to optimize:

## Step 1: Run Optimization Scripts

1. **Check current usage:**
   ```sql
   -- Run: scripts/check_disk_io_usage.sql
   ```
   This will show you:
   - Largest tables
   - Unused indexes
   - Slow queries
   - Missing indexes

2. **Apply optimizations:**
   ```sql
   -- Run: scripts/optimize_disk_io_budget.sql
   ```
   This will:
   - Add missing critical indexes
   - Create materialized views for analytics
   - Optimize table statistics

## Step 2: Code Optimizations Needed

### 🔴 Critical: SuperAdminAnalytics.tsx

**Problem:** Fetching up to 50,000 orders without proper filtering

**Location:** `src/components/SuperAdminAnalytics.tsx` (Line 197)

**Fix:**
```typescript
// BEFORE (Line 185-197):
.limit(50000); // High limit for analytics

// AFTER - Add date filtering FIRST, then limit:
.gte('created_at', startDate.toISOString())
.lte('created_at', endDate.toISOString())
.order('created_at', { ascending: false })
.limit(1000); // Reduced limit with proper filtering
```

**Better Solution:** Use the materialized view created by the optimization script:
```typescript
// Use materialized view instead of querying all orders
const { data: analytics } = await supabase
  .from('cafe_analytics_summary')
  .select('*');
```

### 🔴 Critical: POSDashboard.tsx

**Problem:** Fetching ALL orders for a cafe without pagination

**Location:** `src/pages/POSDashboard.tsx` (Line 402)

**Fix:**
```typescript
// BEFORE (Line 402):
const { data, error } = await fullQuery
  .order('created_at', { ascending: false });

// AFTER - Add pagination:
const { data, error } = await fullQuery
  .order('created_at', { ascending: false })
  .limit(50) // Add limit
  .range(0, 49); // Add pagination
```

### 🟡 Medium: Real-time Subscriptions

**Problem:** Multiple real-time subscriptions per cafe causing constant I/O

**Locations:**
- `src/pages/CafeDashboard.tsx` (Line 894)
- `src/pages/POSDashboard.tsx` (via `usePOSOrderUpdates`)
- `src/hooks/usePOSOrderUpdates.tsx` (Line 84)

**Fix:** Consolidate subscriptions and add proper cleanup:
```typescript
// Ensure subscriptions are properly cleaned up
useEffect(() => {
  const channel = supabase.channel(...);
  // ... setup
  
  return () => {
    supabase.removeChannel(channel); // CRITICAL: Cleanup
  };
}, [dependencies]);
```

## Step 3: Database Maintenance

### Refresh Materialized View (Run Daily)

```sql
-- Run this daily (or set up a cron job):
SELECT refresh_cafe_analytics();
```

### Monitor Disk I/O Usage

Check Supabase Dashboard → Settings → Usage to monitor:
- Disk I/O Budget remaining
- Current usage patterns
- Peak usage times

## Step 4: Long-term Solutions

### Option A: Upgrade Compute
- Upgrade to a higher Supabase plan with more Disk I/O Budget
- Consider dedicated compute for high-traffic periods

### Option B: Implement Caching
- Use React Query caching more aggressively
- Cache cafe lists, menu items, etc.
- Reduce redundant queries

### Option C: Archive Old Data
- Move completed orders older than 90 days to archive table
- Keep only recent orders in main `orders` table
- Use separate analytics database for historical data

## Quick Wins (Immediate Impact)

1. ✅ **Run optimization scripts** (5 minutes)
2. ✅ **Add pagination to POSDashboard** (10 minutes)
3. ✅ **Reduce SuperAdminAnalytics limit** (5 minutes)
4. ✅ **Refresh materialized view daily** (1 minute)

## Monitoring

After applying fixes, monitor:
- Supabase Dashboard → Usage → Disk I/O
- Query performance in Supabase Dashboard → Database → Query Performance
- Application response times

## Expected Results

After optimizations:
- **50-70% reduction** in Disk I/O usage
- **Faster query times** (indexes)
- **Lower database load** (materialized views)
- **Better scalability** (pagination)

---

**Priority Order:**
1. 🔴 Run optimization scripts
2. 🔴 Fix SuperAdminAnalytics pagination
3. 🔴 Fix POSDashboard pagination
4. 🟡 Optimize real-time subscriptions
5. 🟢 Set up daily materialized view refresh

