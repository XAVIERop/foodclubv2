# 🚚 Delivery System Setup - Correct Order

## ⚠️ **Important: Setup Order**

The delivery system must be set up in the correct order:

---

## ✅ **Step 1: Create Tables and Functions**

**Run:** `scripts/create_delivery_system.sql`

This script creates:
- Enum types
- Tables (delivery_riders, delivery_assignments, delivery_tracking, delivery_earnings)
- Functions
- Triggers
- RLS policies

**If you get errors:**
- "Type already exists" → Script handles this automatically
- "Policy already exists" → Continue to Step 2
- "Table already exists" → Script uses `CREATE TABLE IF NOT EXISTS`, so it's safe

---

## ✅ **Step 2: Fix Policies (Only if needed)**

**Run:** `scripts/fix_delivery_policies.sql`

**Only run this if:**
- You get "policy already exists" errors in Step 1
- You need to recreate policies

**Do NOT run this if:**
- Tables don't exist yet (you'll get "relation does not exist" error)
- You haven't run Step 1 yet

---

## ✅ **Step 3: Add GHS Main Gate Config**

**Run:** `scripts/add_ghs_main_gate_config.sql`

This adds GHS Main Gate coordinates to the system.

---

## ✅ **Step 4: Verify Setup**

**Run:** `scripts/quick_check_delivery_system.sql`

You should see all ✅ (green checkmarks).

---

## 🔄 **Current Status**

Based on your error:
- ❌ **Tables don't exist yet** → You need to run Step 1 first
- The `fix_delivery_policies.sql` script requires tables to exist

---

## 📋 **Action Plan**

1. **Run `scripts/create_delivery_system.sql`** first
   - This creates all tables, functions, and policies
   - If you get "policy already exists" errors, that's okay - continue
   
2. **If policies have issues**, then run `scripts/fix_delivery_policies.sql`

3. **Run `scripts/add_ghs_main_gate_config.sql`**

4. **Verify with `scripts/quick_check_delivery_system.sql`**

---

**Start with Step 1: Run `scripts/create_delivery_system.sql` now!**


