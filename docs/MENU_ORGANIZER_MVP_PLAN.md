# 🎯 Menu Organizer MVP - Feature Plan

## 💡 Vision
A drag-and-drop menu management system for cafe owners to easily organize, update, and manage their menus without technical knowledge.

---

## 🚀 MVP Features (10+ Core Features)

### **1. Drag & Drop Reordering** ⭐ (Core Feature)
- **Items**: Drag items within categories to reorder
- **Categories**: Drag categories to change display order
- **Visual Feedback**: Smooth animations, drop zones
- **Auto-save**: Saves order automatically on drop
- **Impact**: Instant menu organization, no manual `display_order` updates

### **2. Create/Edit/Delete Menu Items**
- **Quick Add**: Modal/form to add new items
- **Inline Editing**: Click to edit name, price, description
- **Bulk Delete**: Select multiple items to delete
- **Validation**: Required fields (name, price, category)
- **Impact**: No more SQL queries needed for menu updates

### **3. Create/Edit/Delete Categories**
- **Add Category**: Quick category creation
- **Rename Categories**: Click to edit category name
- **Delete with Items**: Option to move items or delete category
- **Category Icons**: Optional icon/image per category
- **Impact**: Easy category management

### **4. Quick Availability Toggle**
- **Bulk Toggle**: Select multiple items, toggle availability
- **Category Toggle**: Enable/disable entire category
- **Visual Indicator**: Red/green badges for availability
- **Quick Actions**: "Disable all non-veg" type actions
- **Impact**: Fast response to stock issues

### **5. Image Management**
- **Upload Images**: Drag & drop image upload
- **ImageKit Integration**: Auto-upload to ImageKit
- **Image Preview**: Thumbnail in menu organizer
- **Replace Image**: Easy image replacement
- **Impact**: Visual menu management

### **6. Price Management**
- **Inline Price Edit**: Click price to edit
- **Bulk Price Update**: Update prices by percentage or fixed amount
- **Price History**: Track price changes (optional)
- **Currency Formatting**: Auto-format prices
- **Impact**: Easy pricing adjustments

### **7. Search & Filter**
- **Search Items**: Find items by name
- **Filter by Category**: Quick category filter
- **Filter by Availability**: Show only available/unavailable
- **Filter by Type**: Veg/Non-veg filter
- **Impact**: Find items quickly in large menus

### **8. Preview Mode**
- **Live Preview**: See how menu looks to customers
- **Mobile Preview**: Toggle mobile/desktop view
- **Real-time Updates**: Changes reflect immediately
- **Impact**: Cafe owners see exactly what customers see

### **9. Duplicate Items/Categories**
- **Duplicate Item**: One-click item duplication
- **Duplicate Category**: Copy entire category with items
- **Smart Naming**: Auto-append "Copy" to name
- **Impact**: Fast menu expansion

### **10. Bulk Operations**
- **Select Multiple**: Checkbox selection
- **Bulk Actions**: 
  - Enable/Disable selected items
  - Delete selected items
  - Move to category
  - Update price by %
  - Change category
- **Impact**: Efficient bulk management

### **11. Category Collapse/Expand**
- **Collapsible Categories**: Click to collapse/expand
- **Remember State**: Save collapsed state
- **All Expand/Collapse**: Quick toggle all
- **Impact**: Better navigation for large menus

### **12. Item Details Panel**
- **Side Panel**: Click item to see full details
- **Edit All Fields**: Name, price, description, image, availability
- **Item Stats**: View count, order count (if available)
- **Quick Actions**: Duplicate, delete, archive
- **Impact**: Comprehensive item management

---

## 🎨 UI/UX Design Ideas

### **Layout:**
```
┌─────────────────────────────────────────────────┐
│  Menu Organizer - Banna's Chowki                │
├─────────────────────────────────────────────────┤
│  [Search] [Filter ▼] [+ Add Item] [+ Category] │
├─────────────────────────────────────────────────┤
│  📁 Basmati Rice & Pulao          [▼] [⚙️]     │
│     ├ 🍚 Chicken Fried Rice    ₹199  [✓] [✏️]  │
│     ├ 🍚 Jeera Rice            ₹100  [✓] [✏️]  │
│     └ 🍚 Mutton Fried Rice     ₹279  [✓] [✏️]  │
│                                                  │
│  📁 Chicken Starters              [▼] [⚙️]     │
│     ├ 🍗 Chicken Drumstick     ₹249  [✓] [✏️]  │
│     └ [Drag items here to reorder]             │
│                                                  │
│  📁 Tandoor E Khaas (Non Veg)     [▼] [⚙️]     │
│     └ [Empty - drag items here]                │
└─────────────────────────────────────────────────┘
```

### **Key Interactions:**
- **Drag Handle**: ⋮⋮ icon on left of items
- **Quick Edit**: Click item name/price to edit inline
- **Context Menu**: Right-click for actions
- **Keyboard Shortcuts**: 
  - `Ctrl+N` - New item
  - `Ctrl+S` - Save
  - `Delete` - Delete selected
  - `Ctrl+D` - Duplicate

---

## 🛠️ Technical Implementation

### **Tech Stack:**
- **Frontend**: React + TypeScript (existing)
- **Drag & Drop**: `@dnd-kit/core` or `react-beautiful-dnd`
- **UI Components**: Existing shadcn/ui components
- **State Management**: React Query for server state
- **Backend**: Supabase (existing)

### **Database Changes Needed:**
```sql
-- Already have:
- menu_items.display_order ✅
- menu_items.category ✅
- menu_items.is_available ✅

-- Might need:
- menu_categories table (if not exists)
  - id, cafe_id, name, display_order, is_active
```

### **API Endpoints:**
- `GET /api/menu/{cafe_id}` - Get menu with items
- `PUT /api/menu/items/{id}` - Update item
- `POST /api/menu/items` - Create item
- `DELETE /api/menu/items/{id}` - Delete item
- `PUT /api/menu/reorder` - Bulk reorder items/categories
- `POST /api/menu/categories` - Create category
- `PUT /api/menu/categories/{id}` - Update category

---

## 📊 Priority Ranking

### **Phase 1 (Must Have - Week 1):**
1. ✅ Drag & Drop Reordering
2. ✅ Create/Edit/Delete Items
3. ✅ Create/Edit/Delete Categories
4. ✅ Quick Availability Toggle
5. ✅ Preview Mode

### **Phase 2 (Should Have - Week 2):**
6. ✅ Image Management
7. ✅ Search & Filter
8. ✅ Duplicate Items
9. ✅ Bulk Operations
10. ✅ Category Collapse/Expand

### **Phase 3 (Nice to Have - Week 3):**
11. ✅ Price Management (bulk)
12. ✅ Item Details Panel
13. ✅ Item Statistics
14. ✅ Export/Import (CSV)
15. ✅ Undo/Redo

---

## 🎯 Success Metrics

- **Time Saved**: Reduce menu update time from 30min to 5min
- **Ease of Use**: Cafe owners can update menus without help
- **Error Reduction**: No more SQL syntax errors
- **Adoption**: 80%+ cafes using the organizer within 1 month

---

## 💭 Additional Ideas (Future)

- **Menu Templates**: Pre-built category structures
- **Seasonal Menus**: Save/restore menu versions
- **Analytics**: Most ordered items, category performance
- **Multi-language**: Support for multiple languages
- **Menu Scheduling**: Auto-enable/disable items by time
- **Combo Builder**: Create combo meals from items
- **Nutrition Info**: Add calories, allergens
- **QR Code Menu**: Generate QR for printed menus

---

## 🤔 Questions to Consider

1. **Access Control**: Who can edit menus? (Cafe owners only? Admins?)
2. **Audit Trail**: Should we track who changed what?
3. **Approval Workflow**: Do changes need admin approval?
4. **Mobile Support**: Should this work on mobile/tablet?
5. **Real-time Sync**: Multiple people editing same menu?

---

## 🚀 Next Steps

1. **Design Mockups**: Create UI mockups for approval
2. **Database Schema**: Finalize any schema changes
3. **API Design**: Design REST endpoints
4. **Component Architecture**: Plan React component structure
5. **Prototype**: Build basic drag & drop prototype
6. **User Testing**: Test with 1-2 cafe owners
7. **Iterate**: Refine based on feedback

---

**What do you think? Should we start with Phase 1 features? Any other features you'd prioritize?**



