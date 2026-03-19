# 🧪 Test Auto-Assignment - Complete Guide

## ✅ **Prerequisites Ready!**

- ✅ 5 off-campus cafes with coordinates
- ✅ 2 test riders (available)

---

## 🧪 **How to Test**

### **Option 1: Test with Real Order** (Recommended)

1. **Place a test order:**
   - Go to your app
   - Order from an **off-campus cafe** (e.g., Amor, Banna's Chowki, BG The Food Cart)
   - Complete checkout

2. **Confirm the order:**
   - Go to cafe dashboard
   - Change order status to `'confirmed'`
   - **Trigger should automatically assign a rider!**

3. **Check assignment:**
   ```sql
   SELECT 
     o.order_number,
     c.name as cafe_name,
     dr.full_name as rider_name,
     da.status,
     da.distance_km,
     da.total_earnings
   FROM public.orders o
   JOIN public.cafes c ON o.cafe_id = c.id
   LEFT JOIN public.delivery_assignments da ON da.order_id = o.id
   LEFT JOIN public.delivery_riders dr ON da.rider_id = dr.id
   WHERE o.status = 'confirmed'
     AND c.location_scope = 'off_campus'
   ORDER BY o.created_at DESC
   LIMIT 1;
   ```

---

### **Option 2: Manual Test**

1. **Get an order ID:**
   ```sql
   SELECT id, order_number 
   FROM public.orders 
   WHERE status = 'confirmed' 
     AND id IN (
       SELECT o.id FROM public.orders o
       JOIN public.cafes c ON o.cafe_id = c.id
       WHERE c.location_scope = 'off_campus'
     )
   LIMIT 1;
   ```

2. **Test assignment manually:**
   ```sql
   SELECT auto_assign_delivery_rider('ORDER_ID_HERE');
   ```

---

## ✅ **Expected Result**

When an order from an **off-campus cafe** is confirmed:

1. ✅ **Trigger fires** automatically
2. ✅ **Rider is assigned** (nearest available rider)
3. ✅ **Assignment created** in `delivery_assignments` table
4. ✅ **Earnings calculated** (distance, order value, peak hours)
5. ✅ **Rider status** changes to 'busy'

---

## 🔍 **What to Check**

After confirming an order:

1. **Check assignment:**
   ```sql
   SELECT * FROM public.delivery_assignments 
   ORDER BY assigned_at DESC LIMIT 1;
   ```

2. **Check rider status:**
   ```sql
   SELECT full_name, status FROM public.delivery_riders;
   ```
   - Assigned rider should be 'busy'

3. **Check earnings:**
   ```sql
   SELECT 
     distance_km,
     base_earnings,
     distance_surge,
     delivery_fee,
     peak_bonus,
     total_earnings
   FROM public.delivery_assignments 
   ORDER BY assigned_at DESC LIMIT 1;
   ```

---

## 🚀 **Ready to Test!**

**Place an order from an off-campus cafe and confirm it!**

The auto-assignment should work automatically. 🎯


