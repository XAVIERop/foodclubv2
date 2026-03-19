# Menu Item Management Locations

This document lists all places in the application where menu items can be managed (created, edited, deleted, or organized).

## Total: **3 Main Locations**

---

## 1. **Menu Organizer** (`/admin/menu-organizer/:cafeId?`)

**File**: `src/pages/MenuOrganizer.tsx`  
**Route**: `/admin/menu-organizer/:cafeId?`  
**Access**: Cafe owners (their own cafe) or Super admins (any cafe)  
**Purpose**: Full-featured menu organization and management

**Features**:
- Create, edit, delete menu items
- Organize items by category
- Drag and drop reordering (categories and items)
- Availability toggles
- Stock management
- Table order pricing
- Search and filtering
- Inline editing
- Category management

**Best For**: Comprehensive menu management with visual organization

---

## 2. **POS Dashboard - Database/Inventory Tab** (`/pos-dashboard`)

**File**: `src/components/MenuManagement.tsx` (used in `src/pages/POSDashboard.tsx`)  
**Route**: `/pos-dashboard` → "Database" or "Inventory" tab  
**Access**: Cafe owners and staff (their own cafe)  
**Purpose**: Quick menu item management from POS dashboard

**Features**:
- View all menu items (grid/list view)
- Edit prices inline
- Toggle availability (available/unavailable)
- Stock quantity management
- Bulk operations (mark out of stock, price updates)
- Search and category filtering
- Quick edits

**Best For**: Quick updates during operations, price changes, stock management

---

## 3. **Super Admin Dashboard - Menu Items Tab** (`/super-admin`)

**File**: `src/components/SuperAdminMenuItems.tsx` (used in `src/pages/SuperAdminDashboard.tsx`)  
**Route**: `/super-admin` → "Menu Items" tab  
**Access**: Super admins only  
**Purpose**: Manage menu items across ALL cafes

**Features**:
- View all menu items from all cafes
- Create new menu items for any cafe
- Edit menu items for any cafe
- Delete menu items
- Filter by cafe and category
- Search functionality

**Best For**: System-wide menu management, fixing issues, bulk operations across cafes

---

## Summary

| Location | User Type | Scope | Best For |
|----------|-----------|-------|----------|
| Menu Organizer | Cafe Owner / Super Admin | Single cafe | Full menu organization |
| POS Dashboard | Cafe Owner / Staff | Own cafe only | Quick edits during operations |
| Super Admin Dashboard | Super Admin | All cafes | System-wide management |

---

## Recommendation

- **Cafe Owners**: Use **Menu Organizer** for comprehensive management, **POS Dashboard** for quick updates
- **Super Admins**: Use **Super Admin Dashboard** for cross-cafe management, **Menu Organizer** for detailed organization





