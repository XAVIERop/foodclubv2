# Final Fix Instructions - Duplicate Order Numbers

## ⚠️ Current Error
"duplicate key value violates unique constraint "orders_order_number_key""

## ✅ Solution (Run in Order)

### Step 1: Sync Counters (CRITICAL - Run This First!)

Go to Supabase SQL Editor and run:
```sql
-- scripts/sync_order_counters_with_actual_orders.sql
```

**This will:**
- Fix Pizza Picasso: counter 2 → 0 (no orders today)
- Sync all other cafes
- Reset counters that are ahead of actual orders

**Expected Result:**
- Pizza Picasso counter should become 0
- Next order will be PPI000001

---

### Step 2: Run Main Fix Script

After syncing, run:
```sql
-- scripts/fix_order_number_race_condition_atomic.sql
```

**This will:**
- Update `generate_daily_order_number` to skip existing numbers
- Update `create_order_with_items` with exception handling
- Fix cafe prefixes (PBA vs PPI)

---

### Step 3: Verify

Run this query to check counters are synced:
```sql
SELECT 
  c.name as cafe_name,
  doc.current_counter as counter,
  COALESCE(MAX(CAST(SUBSTR(o.order_number, 4) AS INTEGER)), 0) as actual_max
FROM public.daily_order_counters doc
JOIN public.cafes c ON doc.cafe_id = c.id
LEFT JOIN public.orders o ON o.cafe_id = doc.cafe_id 
  AND DATE(o.created_at) = CURRENT_DATE
  AND o.order_number ~ '^[A-Z]{3}[0-9]{6}$'
WHERE doc.order_date = CURRENT_DATE
GROUP BY c.name, doc.cafe_id, doc.current_counter
ORDER BY c.name;
```

**Pizza Picasso should show:**
- counter: 0
- actual_max: 0

---

### Step 4: Test

1. Try placing an order from Pizza Picasso
2. Should get: PPI000001
3. Try placing another order
4. Should get: PPI000002

---

## 🔍 If Still Getting Errors

If you still get duplicate errors after running both scripts:

1. **Check if scripts ran successfully:**
   - Look for success messages
   - Check for any error messages

2. **Manually reset Pizza Picasso counter:**
   ```sql
   UPDATE public.daily_order_counters
   SET current_counter = 0
   WHERE cafe_id = (SELECT id FROM public.cafes WHERE name LIKE '%Pizza Picasso%')
     AND order_date = CURRENT_DATE;
   ```

3. **Verify function was updated:**
   ```sql
   SELECT proname, prosrc 
   FROM pg_proc 
   WHERE proname = 'create_order_with_items';
   ```
   Should show the function with exception handling.

---

## 📋 Summary

**The fix requires TWO scripts in order:**
1. ✅ Sync script (fixes current state)
2. ✅ Main fix script (prevents future issues)

**After both scripts:**
- Counters will be synced
- Exception handler will catch duplicates
- Function will auto-retry with new numbers
- No more duplicate errors!

---

**Run the sync script FIRST, then the main fix script!**


