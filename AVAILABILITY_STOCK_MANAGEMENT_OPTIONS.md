# Availability & Stock Management Options

This document lists all the different ways to mark items as available/unavailable and out of stock/in stock.

---

## Summary: **9 Different Options**

### **is_available** (Available / Not Available): **4 options**
### **out_of_stock** (Out of Stock / In Stock): **5 options**

---

## 1. **is_available** Management (Available / Not Available)

### Option 1: POS Dashboard - Inventory Tab (Single Item Toggle)
**Location**: `/pos-dashboard` → "Inventory" tab  
**File**: `src/components/MenuManagement.tsx`  
**Method**: `toggleAvailability()`  
**UI**: Switch toggle for each item  
**Scope**: Single item at a time

---

### Option 2: POS Dashboard - Inventory Tab (Bulk for Selected Items)
**Location**: `/pos-dashboard` → "Inventory" tab  
**File**: `src/components/MenuManagement.tsx`  
**Method**: `bulkToggleAvailability()`  
**UI**: Checkboxes to select items, then "Mark Available" / "Mark Unavailable" buttons  
**Scope**: Multiple selected items (checkbox selection)

---

### Option 3: Menu Organizer (Single Item Toggle)
**Location**: `/admin/menu-organizer/:cafeId?`  
**File**: `src/pages/MenuOrganizer.tsx`  
**Method**: `handleToggleAvailability()`  
**UI**: Switch toggle in the item card  
**Scope**: Single item at a time

---

### Option 4: Super Admin Dashboard - Edit Modal
**Location**: `/super-admin` → "Menu Items" tab  
**File**: `src/components/SuperAdminMenuItems.tsx`  
**Method**: Edit modal form  
**UI**: Switch toggle in edit modal (can edit while updating other fields)  
**Scope**: Single item at a time (part of edit form)

---

## 2. **out_of_stock** Management (Out of Stock / In Stock)

### Option 1: POS Dashboard - Inventory Tab (Single Item Toggle)
**Location**: `/pos-dashboard` → "Inventory" tab  
**File**: `src/components/MenuManagement.tsx`  
**Method**: `toggleOutOfStock()`  
**UI**: Switch toggle for each item  
**Scope**: Single item at a time

---

### Option 2: POS Dashboard - Inventory Tab (Bulk with Filters)
**Location**: `/pos-dashboard` → "Inventory" tab → "Bulk Stock Management" section  
**File**: `src/components/MenuManagement.tsx`  
**Method**: `executeBulkStockUpdate()`  
**UI**: Filter dropdown (All / Category / Veg / Non-Veg) + "Mark Out of Stock" / "Mark In Stock" buttons  
**Scope**: All items matching filter criteria
**Filters Available**:
- All items
- By category (specific category)
- Vegetarian items only
- Non-vegetarian items only

---

### Option 3: Menu Organizer (Bulk with Filters)
**Location**: `/admin/menu-organizer/:cafeId?` → Bulk Actions section  
**File**: `src/pages/MenuOrganizer.tsx`  
**Method**: `executeBulkStockUpdate()`  
**UI**: Filter dropdown (All / Category / Veg / Non-Veg) + "Mark Out of Stock" / "Mark In Stock" buttons  
**Scope**: All items matching filter criteria
**Filters Available**:
- All items
- By category (specific category)
- Vegetarian items only
- Non-vegetarian items only

---

### Option 4: Cafe Management Page (Single Item Toggle)
**Location**: `/cafe-management`  
**File**: `src/pages/CafeManagement.tsx`  
**Method**: `toggleItemStock()`  
**UI**: Switch toggle in menu items list  
**Scope**: Single item at a time

---

### Option 5: Super Admin Dashboard - Edit Modal
**Location**: `/super-admin` → "Menu Items" tab  
**File**: `src/components/SuperAdminMenuItems.tsx`  
**Method**: Edit modal form  
**UI**: Switch toggle in edit modal (can edit while updating other fields)  
**Scope**: Single item at a time (part of edit form)

---

## Quick Reference Table

| Status Type | Location | Method | Scope | Filter Options |
|------------|----------|--------|-------|----------------|
| **is_available** | POS Dashboard - Inventory | Single Toggle | Single item | - |
| **is_available** | POS Dashboard - Inventory | Bulk Selected | Selected items | Checkbox selection |
| **is_available** | Menu Organizer | Single Toggle | Single item | - |
| **is_available** | Super Admin - Edit Modal | Form Switch | Single item | - |
| **out_of_stock** | POS Dashboard - Inventory | Single Toggle | Single item | - |
| **out_of_stock** | POS Dashboard - Inventory | Bulk Filtered | Filtered items | All / Category / Veg / Non-Veg |
| **out_of_stock** | Menu Organizer | Bulk Filtered | Filtered items | All / Category / Veg / Non-Veg |
| **out_of_stock** | Cafe Management | Single Toggle | Single item | - |
| **out_of_stock** | Super Admin - Edit Modal | Form Switch | Single item | - |

---

## Key Differences

### **is_available** vs **out_of_stock**
- **is_available**: Controls if item appears on menu (visible/hidden)
  - `is_available = false`: Item is **hidden** from menu page (not visible to customers)
  - `is_available = true`: Item is **visible** on menu page
- **out_of_stock**: Controls if item can be ordered (displayed with "Out of Stock" badge)
  - `out_of_stock = true`: Item is **visible** on menu page but shows "Out of Stock" badge (grayed out, cannot be ordered)
  - `out_of_stock = false`: Item is **visible** on menu page and can be ordered normally

### **Bulk Operations**
- **is_available**: Only supports bulk for manually selected items (checkbox selection)
- **out_of_stock**: Supports bulk with filters (All / Category / Veg / Non-Veg)

---

## Recommendations

**For Quick Single Item Updates:**
- Use **POS Dashboard - Inventory** tab (both available and stock toggles)

**For Bulk Operations:**
- Use **POS Dashboard - Inventory** → Bulk Stock Management (for out_of_stock)
- Use **Menu Organizer** → Bulk Actions (for out_of_stock)

**For Comprehensive Management:**
- Use **Menu Organizer** for full menu organization
- Use **Super Admin Dashboard** for cross-cafe management

