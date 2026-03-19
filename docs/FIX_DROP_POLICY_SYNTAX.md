# 🔧 Fix DROP POLICY Syntax Errors

## ⚠️ **Problem**

The `create_delivery_system.sql` file has malformed DROP POLICY statements. 

**Wrong syntax:**
```sql
DROP POLICY IF EXISTS "Policy Name"
  ON table_name FOR SELECT
  USING (...)
```

**Correct syntax:**
```sql
DROP POLICY IF EXISTS "Policy Name" ON table_name;
CREATE POLICY "Policy Name"
  ON table_name FOR SELECT
  USING (...)
```

---

## ✅ **Quick Fix Options**

### **Option 1: Skip Policies, Then Fix (Recommended)**

1. **Comment out the RLS policies section** (lines ~491-600) in `create_delivery_system.sql`
2. **Run the script** - This will create tables and functions
3. **Run `scripts/fix_delivery_policies.sql`** - This creates all policies correctly

### **Option 2: Manual Fix**

Find and replace all instances of:
```sql
DROP POLICY IF EXISTS "Policy Name"
  ON table_name FOR SELECT/USING/etc.
```

With:
```sql
DROP POLICY IF EXISTS "Policy Name" ON table_name;
CREATE POLICY "Policy Name"
  ON table_name FOR SELECT/USING/etc.
```

---

## 📋 **Policies to Fix**

All DROP POLICY statements in these sections need fixing:
- Delivery Assignments Policies (lines ~522-560)
- Delivery Tracking Policies (lines ~562-589)
- Delivery Earnings Policies (lines ~591-600)

---

## 🚀 **Recommended Approach**

**Just use `scripts/fix_delivery_policies.sql` after creating tables!**

1. Comment out RLS section in `create_delivery_system.sql`
2. Run `create_delivery_system.sql` (creates tables/functions)
3. Run `fix_delivery_policies.sql` (creates policies correctly)

This is the fastest way to get it working!


