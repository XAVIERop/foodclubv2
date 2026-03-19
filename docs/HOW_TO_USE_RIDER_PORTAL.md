# 🚴 How to Use the Rider Portal

## 📍 **Access the Portal**

1. **Navigate to**: `http://localhost:8080/rider-portal` (or your production URL)
2. **Login** with your rider credentials:
   - Email: Your rider email (e.g., `rider1@mujfoodclub.in`)
   - Password: Your password

---

## 🔐 **Prerequisites**

Before you can use the portal, make sure:

1. ✅ You have a rider account in the system
2. ✅ Your rider account is linked to an auth account (`user_id` is set)
3. ✅ Your rider status is `is_active = true`

**Check your account status:**
```sql
-- Run in Supabase SQL Editor
SELECT 
  full_name,
  email,
  status,
  CASE 
    WHEN user_id IS NOT NULL THEN '✅ Ready to login'
    ELSE '❌ Needs auth account setup'
  END as account_status
FROM public.delivery_riders
WHERE email = 'your-email@mujfoodclub.in';
```

---

## 🎯 **Main Features**

### **1. Status Management**

At the top of the dashboard, you'll see your current status with three buttons:

- **🟢 Available** - You're ready to accept new deliveries
- **🟡 Busy** - You're currently on a delivery (automatically set when you accept)
- **🔴 Offline** - You're not taking deliveries

**How to use:**
- Click any status button to change your availability
- Status updates immediately
- When you accept an assignment, status automatically changes to "Busy"
- When you complete a delivery, status automatically changes back to "Available"

---

### **2. Dashboard Stats**

The dashboard shows three key metrics:

- **Today's Deliveries** - Number of deliveries completed today
- **Today's Earnings** - Total earnings from today's deliveries
- **Active Assignments** - Number of orders currently in progress

These stats update automatically as you complete deliveries.

---

### **3. Order Management Tabs**

The portal has three main tabs:

#### **📋 Pending Tab**
- Shows new delivery assignments waiting for your acceptance
- Each assignment shows:
  - Order number
  - Cafe name
  - Delivery location (block/address)
  - Estimated earnings
  - Distance (if calculated)
- **Actions:**
  - **Accept** - Accept the delivery assignment
  - **Reject** - Decline the assignment (it will be assigned to another rider)

#### **🚚 Active Tab**
- Shows deliveries you've accepted and are currently working on
- Each active delivery shows:
  - Order number
  - Cafe name and location
  - Customer name and phone
  - Delivery address
  - Current status (Accepted → Picked Up → In Transit → Delivered)
- **Actions:**
  - **Mark Picked Up** - When you've collected the order from the cafe
  - **Mark In Transit** - When you're on the way to the customer
  - **Mark Delivered** - When you've completed the delivery
  - **Navigate** - Opens Google Maps with the delivery address (ready for integration)
  - **Call Customer** - Opens phone dialer with customer's number

#### **✅ Completed Tab**
- Shows all your past deliveries
- Each completed delivery shows:
  - Order number
  - Delivery date and time
  - Earnings from that delivery
  - Delivery status

---

## 📱 **Step-by-Step Workflow**

### **Step 1: Set Your Status**
1. Open the rider portal
2. Make sure your status is set to **"Available"**
3. You'll now receive new delivery assignments

### **Step 2: Receive Assignment**
1. When a new order is confirmed from an off-campus cafe, you'll automatically receive an assignment
2. The assignment appears in the **"Pending"** tab
3. You'll see a notification (if enabled)

### **Step 3: Accept Assignment**
1. Review the order details in the **"Pending"** tab
2. Check:
   - Delivery location
   - Estimated earnings
   - Distance
3. Click **"Accept"**
4. The assignment moves to **"Active"** tab
5. Your status automatically changes to **"Busy"**

### **Step 4: Pick Up Order**
1. Go to the cafe location
2. Collect the order
3. In the **"Active"** tab, click **"Mark Picked Up"**
4. Status updates to "Picked Up"

### **Step 5: Deliver Order**
1. Navigate to the customer's delivery address
2. Click **"Navigate"** to open Google Maps (if integrated)
3. When you're on the way, click **"Mark In Transit"**
4. When you arrive and deliver, click **"Mark Delivered"**
5. The assignment moves to **"Completed"** tab
6. Your status automatically changes back to **"Available"**
7. Earnings are recorded

---

## 🔄 **Real-Time Updates**

The portal uses real-time updates, so:
- New assignments appear automatically (no refresh needed)
- Status changes sync across all open tabs
- Stats update in real-time

---

## 💰 **Earnings**

### **How Earnings Work**
- Each delivery has a base earning amount
- Earnings are calculated based on:
  - Distance traveled
  - Order value
  - Time of day (surge pricing, if enabled)
- Earnings are recorded when you mark delivery as "Delivered"

### **View Earnings**
- **Today's Earnings** - Shown on dashboard
- **Completed Tab** - Shows earnings per delivery
- **Earnings History** - (Coming soon) Detailed breakdown

---

## 🗺️ **Navigation**

### **Current Features:**
- **Navigate Button** - Ready for Google Maps integration
- **Customer Contact** - Click to call customer

### **Future Features:**
- GPS tracking
- Route optimization
- Live location sharing with customers

---

## ⚠️ **Important Notes**

1. **Only Off-Campus Orders**
   - You'll only receive assignments for orders from off-campus cafes
   - On-campus cafes handle their own deliveries

2. **Status Matters**
   - You must be **"Available"** to receive new assignments
   - If you're **"Busy"** or **"Offline"**, you won't get new assignments

3. **Auto-Assignment**
   - Assignments are automatically created when:
     - Order is from an off-campus cafe
     - Order status changes to "confirmed"
     - At least one rider is "available"

4. **Rejecting Assignments**
   - If you reject an assignment, it will be offered to another available rider
   - Too many rejections may affect your rating (if implemented)

---

## 🐛 **Troubleshooting**

### **Issue: Can't Access Portal**
- **Check**: You're logged in with a rider account
- **Check**: Your rider account has `user_id` linked
- **Solution**: Contact admin to set up your auth account

### **Issue: No Assignments Appearing**
- **Check**: Your status is "Available"
- **Check**: Orders are from off-campus cafes
- **Check**: Orders are in "confirmed" status
- **Solution**: Wait for new orders or check with admin

### **Issue: Assignment Shows "No Order Data"**
- **Check**: Order still exists in database
- **Solution**: Refresh the page or contact support

### **Issue: Can't Update Status**
- **Check**: You're connected to the internet
- **Solution**: Refresh the page and try again

---

## 📞 **Support**

If you encounter any issues:
1. Check this guide first
2. Try refreshing the page
3. Check your internet connection
4. Contact the admin team

---

## 🎯 **Quick Reference**

| Action | Location | Button |
|--------|----------|--------|
| Change Status | Top of Dashboard | Available/Busy/Offline |
| Accept Delivery | Pending Tab | Accept |
| Reject Delivery | Pending Tab | Reject |
| Mark Picked Up | Active Tab | Mark Picked Up |
| Mark In Transit | Active Tab | Mark In Transit |
| Mark Delivered | Active Tab | Mark Delivered |
| View Past Deliveries | Completed Tab | (Automatic) |
| Call Customer | Active Tab | Phone Icon |
| Navigate | Active Tab | Navigate Button |

---

## ✅ **Best Practices**

1. **Keep Status Updated**
   - Set to "Available" when ready to work
   - Set to "Offline" when done for the day

2. **Update Status Promptly**
   - Mark "Picked Up" as soon as you collect the order
   - Mark "In Transit" when you leave the cafe
   - Mark "Delivered" immediately after delivery

3. **Check Assignments Regularly**
   - New assignments appear in real-time
   - Accept assignments quickly to avoid reassignment

4. **Contact Customer if Needed**
   - Use the call button if you need directions
   - Be professional and courteous

---

**Ready to start?** Log in to the portal and set your status to "Available"! 🚴‍♂️


