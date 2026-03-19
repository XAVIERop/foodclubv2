# 🎛️ Complete Guide: Cafe On/Off Mechanisms

**Last Updated:** January 2025

---

## 📊 **Database Fields (Supabase)**

### **Primary Fields:**
1. **`is_active`** (BOOLEAN)
   - **Purpose**: Master switch - if false, cafe is completely hidden/disabled
   - **Location**: `public.cafes` table
   - **Default**: `true`
   - **Used in**: Database queries, RLS policies

2. **`accepting_orders`** (BOOLEAN)
   - **Purpose**: Legacy field - overall order acceptance
   - **Location**: `public.cafes` table
   - **Default**: `true`
   - **Auto-updated**: Set to `true` if EITHER `accept_delivery_orders` OR `accept_table_orders` is true
   - **Used in**: Backward compatibility, homepage filtering

3. **`accept_delivery_orders`** (BOOLEAN)
   - **Purpose**: Controls delivery orders specifically
   - **Location**: `public.cafes` table
   - **Default**: `true`
   - **Used in**: Checkout validation, POS controls, database triggers

4. **`accept_table_orders`** (BOOLEAN)
   - **Purpose**: Controls dine-in/table orders specifically
   - **Location**: `public.cafes` table
   - **Default**: `true`
   - **Used in**: Checkout validation, POS controls, database triggers

### **Timing Fields (IST):**
5. **`delivery_enabled`** (BOOLEAN)
   - **Purpose**: Master switch for delivery timing system
   - **Location**: `public.cafes` table
   - **Default**: `true`

6. **`delivery_start_time`** (TIME)
   - **Purpose**: Start time for delivery orders (IST)
   - **Location**: `public.cafes` table
   - **Default**: `'23:00:00'` (11 PM)
   - **Format**: `HH:MM:SS` (24-hour)

7. **`delivery_end_time`** (TIME)
   - **Purpose**: End time for delivery orders (IST)
   - **Location**: `public.cafes` table
   - **Default**: `'02:30:00'` (2:30 AM)
   - **Format**: `HH:MM:SS` (24-hour)

8. **`delivery_crosses_midnight`** (BOOLEAN)
   - **Purpose**: Indicates if delivery window crosses midnight (e.g., 11 PM to 2 AM)
   - **Location**: `public.cafes` table
   - **Default**: `true`

9. **`dine_in_enabled`** (BOOLEAN)
   - **Purpose**: Master switch for dine-in timing system
   - **Location**: `public.cafes` table
   - **Default**: `true`

10. **`dine_in_start_time`** (TIME)
    - **Purpose**: Start time for dine-in orders (IST)
    - **Location**: `public.cafes` table
    - **Default**: `'11:00:00'` (11 AM)
    - **Format**: `HH:MM:SS` (24-hour)

11. **`dine_in_end_time`** (TIME)
    - **Purpose**: End time for dine-in orders (IST)
    - **Location**: `public.cafes` table
    - **Default**: `'23:00:00'` (11 PM)
    - **Format**: `HH:MM:SS` (24-hour)

12. **`takeaway_enabled`** (BOOLEAN)
    - **Purpose**: Master switch for takeaway timing system
    - **Location**: `public.cafes` table
    - **Default**: `true`

13. **`takeaway_start_time`** (TIME)
    - **Purpose**: Start time for takeaway orders (IST)
    - **Location**: `public.cafes` table
    - **Default**: `'11:00:00'` (11 AM)
    - **Format**: `HH:MM:SS` (24-hour)

14. **`takeaway_end_time`** (TIME)
    - **Purpose**: End time for takeaway orders (IST)
    - **Location**: `public.cafes` table
    - **Default**: `'23:00:00'` (11 PM)
    - **Format**: `HH:MM:SS` (24-hour)

---

## 🎮 **Control Locations**

### **1. POS Dashboard** (`src/pages/POSDashboard.tsx`)
**Who can access**: Cafe owners/staff (via `cafe_staff` table)

**Controls Available**:
- ❌ **NO DIRECT TOGGLES** - POS Dashboard doesn't have order acceptance toggles
- ✅ **Can view orders** - Shows orders based on current cafe status
- ✅ **Can update order status** - But cannot change cafe acceptance settings

**Note**: POS Dashboard focuses on order management, not cafe settings.

---

### **2. Cafe Management Page** (`src/pages/CafeManagement.tsx`)
**Who can access**: Cafe owners (via `cafe_staff` table with `role = 'owner'`)

**Controls Available**:
- ✅ **"Accept Delivery Orders" Toggle**
  - **Location**: Order Acceptance card
  - **Function**: `toggleDeliveryOrders()`
  - **Updates**: `accept_delivery_orders` + auto-updates `accepting_orders`
  
- ✅ **"Accept Table Orders" Toggle**
  - **Location**: Order Acceptance card
  - **Function**: `toggleTableOrders()`
  - **Updates**: `accept_table_orders` + auto-updates `accepting_orders`

**UI Features**:
- Green checkmark when enabled
- Red alert icon when disabled
- Status text: "Currently accepting..." or "Not accepting..."

**File**: `src/pages/CafeManagement.tsx` (lines 438-466, 470-498)

---

### **3. Super Admin Dashboard** (`src/pages/SuperAdminDashboard.tsx`)
**Who can access**: Super admins (hardcoded email check)

**Controls Available**:
- ✅ **Quick Toggles in Cafe List**
  - **Location**: Each cafe card in the list view
  - **Delivery Toggle**: Quick switch for `accept_delivery_orders`
  - **Table Toggle**: Quick switch for `accept_table_orders`
  - **Auto-updates**: `accepting_orders` field

- ✅ **Full Edit Modal**
  - **Location**: "Edit Cafe" button opens modal
  - **All fields editable**: `is_active`, `accepting_orders`, `accept_delivery_orders`, `accept_table_orders`
  - **Timing fields**: Can edit all timing configurations

**File**: `src/pages/SuperAdminDashboard.tsx` (lines 348-415)

---

### **4. Operations Dashboard** (`src/pages/OperationsDashboard.tsx`)
**Who can access**: Operations team

**Controls Available**:
- ✅ **Bulk Operations**: Can enable/disable multiple cafes
- ✅ **Cafe Status Overview**: See all cafes and their statuses
- ✅ **Manual Overrides**: Can manually set cafe statuses

---

## 🏠 **Homepage Display** (`src/pages/Index.tsx`)

### **Cafe Filtering Logic**:
**Function**: `isCafeClosed()` (line 47)

**Logic**:
```typescript
const isCafeClosed = (cafe: Cafe): boolean => {
  // If old accepting_orders is false, cafe is closed
  if (!cafe.accepting_orders) {
    return true;
  }
  
  // If both delivery and table orders are disabled, cafe is closed
  const deliveryDisabled = cafe.accept_delivery_orders === false;
  const tableDisabled = cafe.accept_table_orders === false;
  
  return deliveryDisabled && tableDisabled;
};
```

**Display Behavior**:
- ✅ **Open cafes**: Shown first, sorted by priority
- ⚠️ **Closed cafes**: Shown after open cafes, grayed out
- 🔴 **"CLOSED" badge**: Red badge on closed cafe cards
- 🚫 **"Order Now" button**: Disabled for closed cafes

**File**: `src/pages/Index.tsx` (lines 44-58, 120-130)

---

## 🛒 **Checkout Page Restrictions** (`src/pages/Checkout.tsx`)

### **Validation Logic**:

1. **Order Type Availability Check**:
   **Function**: `isOrderTypeAllowed()` (line 262)
   
   **Checks**:
   - ✅ `delivery_enabled` / `dine_in_enabled` / `takeaway_enabled` flags
   - ✅ **IST timing windows** (NEW - just fixed!)
   - ✅ `delivery_start_time` / `delivery_end_time` (IST)
   - ✅ `dine_in_start_time` / `dine_in_end_time` (IST)
   - ✅ `takeaway_start_time` / `takeaway_end_time` (IST)
   - ✅ `delivery_crosses_midnight` flag

2. **Order Acceptance Check**:
   **Function**: `handlePlaceOrder()` (line 632)
   
   **Checks**:
   - ✅ `cafeAcceptDeliveryOrders` for delivery orders
   - ✅ `cafeAcceptTableOrders` for dine-in orders
   - ✅ Either flag for takeaway orders
   - ✅ Falls back to `accepting_orders` if new fields not available

3. **Button Disabled States**:
   - ❌ Disabled if `accept_delivery_orders = false` for delivery
   - ❌ Disabled if `accept_table_orders = false` for dine-in
   - ❌ Disabled if outside timing window (IST)
   - ❌ Disabled if minimum order not met

**Error Messages**:
- "This cafe is not currently accepting delivery orders..."
- "This cafe is not currently accepting table/dine-in orders..."
- Silent blocking for timing restrictions (no error shown)

**File**: `src/pages/Checkout.tsx` (lines 261-273, 632-710, 2722-2735)

---

## 🍽️ **Menu Page** (`src/pages/MenuModern.tsx`)

**Display Logic**:
- Shows menu items regardless of cafe status
- "Add to Cart" button may be disabled if cafe closed
- Order type selection respects timing restrictions

---

## 🎨 **Cafe Card Components**

### **EnhancedCafeCard** (`src/components/EnhancedCafeCard.tsx`)

**Visual Indicators**:
- 🔴 **"CLOSED" Badge**: Red badge in top-left corner
- ⚫ **Grayscale Effect**: Closed cafes appear grayed out
- 🚫 **"Order Now" Button**: Disabled and grayed out
- ✅ **"Open" Badge**: Green badge when open

**Function**: `isCafeClosed()` (line 48) - Same logic as homepage

**File**: `src/components/EnhancedCafeCard.tsx` (lines 48-59, 200-212, 309-314, 349-360)

---

## 🗄️ **Database Triggers & Functions**

### **1. `is_cafe_accepting_orders()` Function**
**Location**: `supabase/migrations/20250110000005_add_delivery_table_order_controls.sql`

**Purpose**: Check if cafe accepts specific order type

**Logic**:
```sql
CREATE OR REPLACE FUNCTION public.is_cafe_accepting_orders(
  cafe_uuid UUID, 
  order_type TEXT DEFAULT 'delivery'
)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.cafes 
    WHERE id = cafe_uuid 
    AND is_active = true 
    AND (
      (order_type = 'delivery' AND accept_delivery_orders = true)
      OR
      (order_type = 'table' AND accept_table_orders = true)
      OR
      (order_type IS NULL AND (accept_delivery_orders = true OR accept_table_orders = true))
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Used in**: Order validation trigger

---

### **2. `validate_order_placement()` Trigger**
**Location**: `supabase/migrations/20250110000005_add_delivery_table_order_controls.sql`

**Purpose**: Prevent order creation if cafe not accepting that order type

**Logic**:
- Determines order type from `delivery_block` and `table_number`
- Calls `is_cafe_accepting_orders()` to validate
- Raises exception if order type not accepted

**Error Messages**:
- "Cafe is not currently accepting delivery orders"
- "Cafe is not currently accepting table orders"

**File**: `supabase/migrations/20250110000005_add_delivery_table_order_controls.sql` (lines 38-61)

---

## ⏰ **Timing-Based Restrictions**

### **How It Works**:
1. **Cafe sets timings** in database (via POS/Cafe Management)
2. **Frontend checks** current IST time against timing windows
3. **Orders blocked** if outside timing window

### **Timing Check Function**:
**Location**: `src/pages/Checkout.tsx` (line 234)

**Function**: `isTimeWithinWindow()`
- Gets current IST time using `Asia/Kolkata` timezone
- Compares against `start_time` and `end_time`
- Handles `crosses_midnight` flag correctly

**Used in**: `isOrderTypeAllowed()` function

---

## 📱 **Where Each Mechanism is Used**

| Mechanism | POS Dashboard | Cafe Management | Super Admin | Homepage | Checkout | Menu | Database Trigger |
|-----------|--------------|-----------------|-------------|----------|---------|------|------------------|
| `is_active` | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `accepting_orders` | ❌ | ❌ | ✅ | ✅ | ✅ (fallback) | ✅ | ✅ |
| `accept_delivery_orders` | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `accept_table_orders` | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `delivery_enabled` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `delivery_start_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `delivery_end_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `dine_in_enabled` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `dine_in_start_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `dine_in_end_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `takeaway_enabled` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `takeaway_start_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |
| `takeaway_end_time` | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ |

---

## 🔄 **Auto-Update Logic**

### **`accepting_orders` Auto-Update**:
When `accept_delivery_orders` or `accept_table_orders` changes:
- **New value** = `accept_delivery_orders` OR `accept_table_orders`
- **Logic**: If EITHER is true, `accepting_orders` = true
- **Location**: `CafeManagement.tsx` (lines 202, 251), `SuperAdminDashboard.tsx` (lines 357, 390)

---

## 🎯 **Summary**

### **What Controls Cafe On/Off:**

1. **Master Switch**: `is_active` (only in Super Admin)
2. **Order Type Switches**: `accept_delivery_orders`, `accept_table_orders` (Cafe Management, Super Admin)
3. **Legacy Switch**: `accepting_orders` (auto-updated, backward compatibility)
4. **Timing Windows**: `*_start_time`, `*_end_time` (IST) - checked in Checkout
5. **Timing Master Switches**: `delivery_enabled`, `dine_in_enabled`, `takeaway_enabled`

### **Where Cafes Can Be Controlled:**

1. ✅ **Cafe Management Page** (`/cafe-management`) - Delivery & Table toggles
2. ✅ **Super Admin Dashboard** (`/super-admin`) - All controls + timing
3. ✅ **Operations Dashboard** (`/ops`) - Bulk operations
4. ❌ **POS Dashboard** (`/pos`) - NO controls (order management only)

### **Where Restrictions Apply:**

1. ✅ **Homepage** - Closed cafes shown but grayed out
2. ✅ **Checkout** - Order type blocked if disabled or outside timing
3. ✅ **Database** - Trigger prevents invalid orders
4. ✅ **Menu Page** - Respects cafe status
5. ✅ **Cafe Cards** - Visual indicators (closed badge, disabled buttons)

---

**Key Files**:
- Database: `supabase/migrations/20250110000005_add_delivery_table_order_controls.sql`
- Cafe Management: `src/pages/CafeManagement.tsx`
- Super Admin: `src/pages/SuperAdminDashboard.tsx`
- Checkout: `src/pages/Checkout.tsx` (lines 234-273)
- Homepage: `src/pages/Index.tsx` (lines 44-58)
- Cafe Cards: `src/components/EnhancedCafeCard.tsx` (lines 48-59)


