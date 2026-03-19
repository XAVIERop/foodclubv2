# 🚚 Batch Delivery System - Setup Guide

## 📋 **Overview**

The batch delivery system groups orders into 30-minute windows and assigns them to riders in batches, improving efficiency and throughput.

---

## 🚀 **Setup Steps**

### **Step 1: Create Database Schema**

Run in Supabase SQL Editor:
```sql
-- Run this first
\i scripts/create_batch_delivery_system.sql
```

This creates:
- `delivery_batches` table
- `cafe_rider_mappings` table (for hardcoded assignments)
- `delivery_batch_config` table (configuration)
- Functions for batch creation and assignment

### **Step 2: Add RLS Policies**

```sql
-- Run this second
\i scripts/add_batch_rls_policies.sql
```

### **Step 3: Disable Real-Time Assignment**

```sql
-- Run this third
\i scripts/update_trigger_for_batching.sql
```

This disables the old real-time assignment trigger since we're using batching now.

### **Step 4: Set Up Cafe-Rider Mappings (Optional)**

If you want to hardcode specific cafes to specific riders:

```sql
-- Run this to set up mappings
\i scripts/setup_cafe_rider_mappings.sql
```

Then uncomment and modify the INSERT statements to assign cafes to riders.

---

## ⚙️ **Configuration**

### **Default Settings**

The system comes with these defaults:
- **Batch Window**: 30 minutes
- **Min Orders**: 1 (creates batch even with single order)
- **Max Orders**: 15 per batch
- **Buffer Time**: 2 minutes before window end to create batch
- **Hardcoded Mappings**: Enabled

### **Change Configuration**

```sql
-- Update batch window to 35 minutes
UPDATE delivery_batch_config
SET value = '35'
WHERE key = 'batch_window_minutes';

-- Disable hardcoded mappings (use nearest rider only)
UPDATE delivery_batch_config
SET value = 'false'
WHERE key = 'enable_hardcoded_mappings';
```

---

## 🔄 **How It Works**

### **Automatic Batch Creation**

Batches are created automatically when:
1. A 30-minute window ends
2. There are ready orders (confirmed, off-campus, not dine-in)
3. At least 1 order is ready (configurable)

### **Manual Batch Creation**

For testing or if auto-create didn't run:

```sql
-- Create batch for current window
\i scripts/manual_create_batch.sql
```

Or use the function directly:
```sql
SELECT auto_create_batches(); -- Creates batches for all eligible windows
```

---

## 🎯 **Assignment Logic**

### **Priority Order:**

1. **Hardcoded Mappings** (if enabled)
   - Check if any cafe in batch has a hardcoded rider
   - If rider is available → assign to that rider
   - If rider not available → fall back to nearest rider

2. **Nearest Rider** (fallback)
   - Calculate distance from rider to first cafe in batch
   - Assign to nearest available rider

### **Example:**

```
Batch has orders from: Amor, Banna's Chowki, BG Food Cart

1. Check hardcoded mappings:
   - Amor → Rider 1 (available) ✅
   - Assign batch to Rider 1

OR if no hardcoded mapping:

2. Find nearest rider:
   - Rider 1: 0.5 km from Amor
   - Rider 2: 1.2 km from Amor
   - Assign to Rider 1 (nearest)
```

---

## 📱 **Rider Portal Changes Needed**

The portal needs to be updated to show batches instead of individual orders:

### **Current View:**
- Individual assignments
- Accept one at a time

### **New View:**
- Batch assignments
- Accept entire batch
- See all orders in batch
- See optimized route

**TODO**: Update `RiderPortal.tsx` to:
1. Query `delivery_batches` instead of `delivery_assignments`
2. Show batch details (orders, cafes, route)
3. Allow accepting entire batch
4. Show batch progress (pickups, deliveries)

---

## 🧪 **Testing**

### **Test Batch Creation**

1. Create some test orders (off-campus cafes, confirmed status)
2. Wait for window to end OR manually trigger:
   ```sql
   SELECT auto_create_batches();
   ```
3. Check if batch was created:
   ```sql
   SELECT * FROM delivery_batches ORDER BY created_at DESC LIMIT 1;
   ```
4. Check if assignments were created:
   ```sql
   SELECT * FROM delivery_assignments WHERE batch_id IS NOT NULL;
   ```

### **Test Hardcoded Mappings**

1. Set up a mapping:
   ```sql
   INSERT INTO cafe_rider_mappings (cafe_id, rider_id, priority)
   SELECT c.id, dr.id, 10
   FROM cafes c, delivery_riders dr
   WHERE c.name = 'Amor' AND dr.email = 'rider1@mujfoodclub.in';
   ```

2. Create a batch with orders from that cafe
3. Verify batch is assigned to the mapped rider

---

## 🔧 **Maintenance**

### **Schedule Auto-Create**

Set up a cron job or Supabase Edge Function to call `auto_create_batches()` every 5-10 minutes.

**Supabase Edge Function Example:**
```typescript
// supabase/functions/create-batches/index.ts
import { createClient } from '@supabase/supabase-js'

Deno.serve(async (req) => {
  const supabase = createClient(...)
  
  const { data, error } = await supabase.rpc('auto_create_batches')
  
  return new Response(JSON.stringify({ batches_created: data }))
})
```

### **Monitor Batches**

```sql
-- View pending batches (no rider assigned)
SELECT * FROM delivery_batches 
WHERE status = 'pending' 
ORDER BY created_at DESC;

-- View active batches
SELECT * FROM delivery_batches 
WHERE status IN ('assigned', 'picked_up', 'in_transit')
ORDER BY created_at DESC;
```

---

## ❓ **FAQ**

**Q: What if no rider is available?**
A: Batch is created with status 'pending'. When a rider becomes available, manually assign or wait for next auto-assignment check.

**Q: What if batch has too many orders?**
A: Currently no limit enforcement. Consider splitting large batches manually or add logic to split batches > 15 orders.

**Q: Can I still use real-time assignment?**
A: Yes, but you'd need to re-enable the trigger. Batching and real-time can't run simultaneously.

**Q: How do I disable batching?**
A: Re-enable the `auto_assign_delivery_trigger` and batches won't be created automatically (though existing batches will still work).

---

## ✅ **Next Steps**

1. ✅ Database schema created
2. ✅ RLS policies added
3. ✅ Trigger disabled
4. ⏳ Update rider portal UI (TODO)
5. ⏳ Add route optimization (TODO)
6. ⏳ Set up auto-create cron job (TODO)

---

**Ready to test?** Run the setup scripts and create a test batch!


