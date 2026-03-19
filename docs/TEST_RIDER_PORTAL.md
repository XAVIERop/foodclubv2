# 🧪 Testing the Rider Portal

## 📋 **Prerequisites Check**

Before testing, verify your rider accounts are set up:

```sql
-- Run in Supabase SQL Editor
SELECT 
  dr.full_name,
  dr.email,
  dr.status,
  CASE 
    WHEN dr.user_id IS NOT NULL THEN '✅ Ready'
    ELSE '❌ Needs auth account'
  END as auth_status
FROM public.delivery_riders dr
WHERE dr.is_active = true;
```

**If you see "❌ Needs auth account"**, follow the steps in `docs/RIDER_CREDENTIALS_GUIDE.md` to create auth accounts.

---

## 🚀 **Step 1: Login to Rider Portal**

1. **Open browser**: Navigate to `http://localhost:8080/rider-portal`
2. **Login** with rider credentials:
   - **Email**: `rider1@mujfoodclub.in` (or `rider2@mujfoodclub.in`)
   - **Password**: (the password you set when creating the auth account)
3. **Verify access**: You should see the rider dashboard

---

## ✅ **Step 2: Test Basic Portal Features**

### **A. Status Toggle**
- Click **"Available"**, **"Busy"**, or **"Offline"**
- Status badge should update
- You should see a success toast notification
- Status should persist after page refresh

### **B. Dashboard Stats**
- Check **"Today's Deliveries"** (should show 0 if no deliveries yet)
- Check **"Today's Earnings"** (should show ₹0.00 if no deliveries)
- Check **"Active Assignments"** count

### **C. Tabs Navigation**
- Click **"Pending"** tab
- Click **"Active"** tab
- Click **"Completed"** tab
- All tabs should load without errors

---

## 📦 **Step 3: Test Auto-Assignment (Full Flow)**

### **A. Place a Test Order**

1. **Open a new browser tab/window** (or use incognito mode)
2. **Login as a regular student** (not a rider)
3. **Navigate to an off-campus cafe**:
   - Go to cafe list
   - Find an off-campus cafe (e.g., Amor, Banna's Chowki, BG The Food Cart)
   - Click to view menu
4. **Add items to cart** and proceed to checkout
5. **Place the order**
   - Fill in delivery details
   - Complete payment (or use test payment)
   - Submit order

### **B. Confirm the Order (Trigger Auto-Assignment)**

1. **Login as cafe owner/staff** (in another tab)
2. **Go to Cafe Dashboard**
3. **Find the test order** you just placed
4. **Change order status to "Confirmed"**
   - This triggers the auto-assignment function
   - A rider should be automatically assigned

### **C. Check Rider Portal**

1. **Go back to the rider portal tab**
2. **Check the "Pending" tab**
   - You should see the new assignment appear
   - Order details should display correctly:
     - Order number
     - Cafe name
     - Delivery location
     - Earnings amount
     - Distance (if calculated)

---

## 🎯 **Step 4: Test Assignment Flow**

### **A. Accept Assignment**

1. In the **"Pending"** tab, find your test assignment
2. Click **"Accept"** button
3. **Verify**:
   - Assignment moves to **"Active"** tab
   - Rider status changes to **"Busy"**
   - Success toast appears

### **B. Update Delivery Status**

1. In the **"Active"** tab, find your accepted assignment
2. **Mark Picked Up**:
   - Click **"Mark Picked Up"**
   - Status should update
3. **Mark In Transit**:
   - Click **"Mark In Transit"**
   - Status should update
4. **Mark Delivered**:
   - Click **"Mark Delivered"**
   - Assignment moves to **"Completed"** tab
   - Rider status changes back to **"Available"**
   - Earnings should be recorded

### **C. Verify Completion**

1. Check **"Completed"** tab
   - Assignment should be listed
   - Delivery time should be shown
   - Earnings should be displayed
2. Check **"Today's Deliveries"** stat
   - Count should increase by 1
3. Check **"Today's Earnings"** stat
   - Amount should increase by the order's earnings

---

## 🔍 **Step 5: Test Edge Cases**

### **A. Reject Assignment**

1. Place another test order
2. When assignment appears in **"Pending"** tab
3. Click **"Reject"**
4. **Verify**:
   - Assignment disappears from pending
   - Another rider should be assigned (if available)

### **B. Multiple Assignments**

1. Place 2-3 test orders from different off-campus cafes
2. Confirm all orders
3. **Verify**:
   - All assignments appear in **"Pending"** tab
   - You can accept multiple assignments
   - Active assignments show correctly

### **C. Real-time Updates**

1. Open rider portal in **two browser windows** (same rider account)
2. Accept an assignment in one window
3. **Verify**: The other window updates automatically (real-time sync)

---

## 🐛 **Troubleshooting**

### **Issue: "Access Denied" message**
- **Solution**: Rider doesn't have auth account or `user_id` not linked
- **Fix**: Follow `docs/RIDER_CREDENTIALS_GUIDE.md`

### **Issue: No assignments appearing**
- **Check**: Order is from an **off-campus cafe**
- **Check**: Order status is **"confirmed"**
- **Check**: At least one rider is **"available"**
- **Check**: Cafe has coordinates in database

### **Issue: Assignment has null order data**
- **Solution**: Already fixed with null checks
- **If still happens**: Check database for orphaned assignments

### **Issue: Auto-assignment not working**
- **Check**: Run this query to verify trigger exists:
```sql
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'auto_assign_delivery_rider_on_order_confirmed';
```
- **Check**: Verify function exists:
```sql
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_name = 'auto_assign_delivery_rider';
```

---

## ✅ **Testing Checklist**

- [ ] Portal loads without errors
- [ ] Status toggle works (Available/Busy/Offline)
- [ ] Stats display correctly (even if 0)
- [ ] Tabs navigate properly
- [ ] Test order placed from off-campus cafe
- [ ] Order confirmed → Assignment appears
- [ ] Assignment shows correct order details
- [ ] Accept assignment works
- [ ] Status updates work (Picked Up → In Transit → Delivered)
- [ ] Completed assignments show in "Completed" tab
- [ ] Earnings update correctly
- [ ] Real-time updates work

---

## 🎉 **Success Criteria**

The rider portal is working correctly if:
1. ✅ Riders can log in and see dashboard
2. ✅ Status toggle updates persist
3. ✅ Assignments appear automatically when orders are confirmed
4. ✅ Riders can accept/reject assignments
5. ✅ Delivery status updates work end-to-end
6. ✅ Earnings are calculated and displayed correctly
7. ✅ Real-time updates work across tabs

---

**Ready to test?** Start with Step 1 and work through each step systematically!

