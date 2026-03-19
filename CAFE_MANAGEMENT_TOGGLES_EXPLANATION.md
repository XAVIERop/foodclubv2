# 🎛️ Cafe Management Toggles - Explanation

**Date:** January 2025

---

## 📋 **What Do These Toggles Do?**

### 1. **Accept Delivery Orders** Toggle

**What it controls:**
- When **ON (enabled)**: Customers can place **delivery orders** to blocks or addresses
- When **OFF (disabled)**: Customers **cannot** place delivery orders

**What happens when disabled:**
- Customers trying to place a delivery order will see: "Delivery Orders Not Available"
- The "Place Order" button will be disabled for delivery orders
- Existing pending delivery orders can still be completed
- Only **NEW** delivery orders are blocked

**Use cases:**
- Cafe is too busy to handle deliveries
- Delivery staff unavailable
- Want to focus on dine-in customers only
- Temporary delivery service suspension

---

### 2. **Accept Table Orders** Toggle

**What it controls:**
- When **ON (enabled)**: Customers can place **dine-in/table orders**
- When **OFF (disabled)**: Customers **cannot** place table orders

**What happens when disabled:**
- Customers trying to place a table order will see: "Table Orders Not Available"
- The "Place Order" button will be disabled for dine-in orders
- Existing pending table orders can still be completed
- Only **NEW** table orders are blocked

**Use cases:**
- Cafe is closed for dine-in
- Renovation or maintenance
- Want to focus on delivery only
- Temporary dine-in service suspension

---

## 🔄 **How They Work Together**

### **Independent Control:**
- You can enable/disable **delivery** and **table** orders **independently**
- Four possible combinations:

| Delivery | Table | Result |
|----------|-------|--------|
| ✅ ON | ✅ ON | Accepts both delivery and table orders |
| ✅ ON | ❌ OFF | Accepts delivery only (no table orders) |
| ❌ OFF | ✅ ON | Accepts table orders only (no delivery) |
| ❌ OFF | ❌ OFF | Cafe is closed (no orders) |

### **Automatic `accepting_orders` Update:**
- The main `accepting_orders` field is automatically updated
- It's set to `true` if **EITHER** delivery **OR** table orders are enabled
- It's set to `false` only if **BOTH** are disabled

---

## 🎯 **Technical Details**

### **Database Fields:**
- `accept_delivery_orders` (boolean) - Controls delivery orders
- `accept_table_orders` (boolean) - Controls table orders
- `accepting_orders` (boolean) - Auto-updated based on above two

### **Order Type Detection:**
- **Delivery Order**: `delivery_block != 'DINE_IN'` AND `table_number IS NULL`
- **Table Order**: `delivery_block = 'DINE_IN'` OR `table_number IS NOT NULL`

### **Validation:**
- Checkout page validates before order placement
- Database trigger validates on order insert
- Specific error messages for each order type

---

## 📱 **User Experience**

### **For Customers:**
- Clear messaging when order type is unavailable
- Button disabled state prevents confusion
- Can still see menu and cafe info
- Can switch to available order type

### **For Cafe Owners:**
- Easy toggle controls
- Real-time status indicators (green checkmark / red alert)
- Instant updates (no page refresh needed)
- Toast notifications confirm changes

---

## ✅ **Navbar Added**

**Status:** ✅ **ADDED**

The cafe management page now includes the global Header component with:
- Navigation menu
- User profile dropdown
- Search functionality
- Cart access
- All standard header features

**File Changed:**
- `src/pages/CafeManagement.tsx`

---

## 🎨 **UI Features**

- **Visual Status Indicators:**
  - ✅ Green checkmark when enabled
  - ⚠️ Red alert when disabled
  
- **Clear Descriptions:**
  - Explains what each toggle does
  - Shows current status
  
- **Real-time Updates:**
  - Changes reflect immediately
  - Toast notifications confirm actions

---

## 📝 **Summary**

**Accept Delivery Orders:**
- Controls whether customers can place delivery orders (to blocks/addresses)
- Independent from table orders
- When OFF: Delivery orders blocked, table orders still work (if enabled)

**Accept Table Orders:**
- Controls whether customers can place dine-in/table orders
- Independent from delivery orders
- When OFF: Table orders blocked, delivery orders still work (if enabled)

**Both Toggles:**
- Work independently
- Can be enabled/disabled separately
- Provide flexible control over order types
- Auto-update main `accepting_orders` field





