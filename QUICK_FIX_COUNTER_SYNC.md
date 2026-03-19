# Quick Fix: Counter Out of Sync

## ⚠️ Current Error
"Order number conflict persists. Counter may be out of sync."

## ✅ Immediate Solution

### Step 1: Sync the Counter (Run This First)

Go to Supabase SQL Editor and run:
```sql
-- scripts/sync_order_counters_with_actual_orders.sql
```

This will:
- Sync all counters with actual orders
- Fix any mismatches
- Show you which cafes have sync issues

### Step 2: Run the Updated Function Script

After syncing, run:
```sql
-- scripts/fix_order_number_race_condition_atomic.sql
```

This includes:
- Automatic counter sync on unique violations
- Better error handling
- Automatic retry logic

---

## 🔍 What Happened?

The counter table (`daily_order_counters`) got ahead of actual orders. This can happen if:
1. An order creation failed after the counter incremented
2. An order was deleted but counter wasn't updated
3. Manual order creation bypassed the counter

---

## ✅ After Running Scripts

1. Try placing the order again
2. The function will now:
   - Automatically sync counters if needed
   - Skip order numbers that already exist
   - Retry with new numbers on conflicts

---

## 📋 Quick SQL to Check Current State

Run this to see counter vs actual orders:

```sql
SELECT 
  c.name as cafe_name,
  doc.current_counter as counter_value,
  COALESCE(MAX(
    CASE 
      WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
        CAST(SUBSTR(o.order_number, 4) AS INTEGER)
      ELSE 0
    END
  ), 0) as actual_max_order_num,
  CASE 
    WHEN doc.current_counter < COALESCE(MAX(
      CASE 
        WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
          CAST(SUBSTR(o.order_number, 4) AS INTEGER)
        ELSE 0
      END
    ), 0) THEN 'Counter BEHIND'
    WHEN doc.current_counter > COALESCE(MAX(
      CASE 
        WHEN o.order_number ~ '^[A-Z]{3}[0-9]{6}$' THEN
          CAST(SUBSTR(o.order_number, 4) AS INTEGER)
        ELSE 0
      END
    ), 0) THEN 'Counter AHEAD (needs sync)'
    ELSE 'In sync'
  END as status
FROM public.daily_order_counters doc
JOIN public.cafes c ON doc.cafe_id = c.id
LEFT JOIN public.orders o ON o.cafe_id = doc.cafe_id 
  AND DATE(o.created_at) = doc.order_date
  AND o.order_number ~ '^[A-Z]{3}[0-9]{6}$'
WHERE doc.order_date = CURRENT_DATE
GROUP BY c.name, doc.cafe_id, doc.current_counter
ORDER BY c.name;
```

---

**Run the sync script first, then try placing the order again!**


