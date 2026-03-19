# 🚀 Menu Organizer - Setup Instructions

## Step 1: Add `display_order` Column to Database

The Menu Organizer needs a `display_order` column to save the order of items. Follow these steps:

### Option A: Using Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Paste the SQL Script**
   - Open the file: `scripts/add_display_order_to_menu_items.sql`
   - Copy the entire contents
   - Paste into the SQL Editor

4. **Run the Script**
   - Click "Run" button (or press Ctrl+Enter / Cmd+Enter)
   - Wait for success message: "✅ Added display_order column and initialized values"

5. **Verify It Worked**
   - You should see a success message
   - The script will show sample data with display_order values

### Option B: Quick SQL (Copy-Paste Ready)

If you prefer, just run this in Supabase SQL Editor:

```sql
-- Add display_order column to menu_items table
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'menu_items' 
        AND column_name = 'display_order'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.menu_items 
        ADD COLUMN display_order INTEGER DEFAULT 0;
        
        CREATE INDEX IF NOT EXISTS idx_menu_items_display_order 
        ON public.menu_items(cafe_id, category, display_order);
        
        UPDATE public.menu_items mi
        SET display_order = sub.row_num - 1
        FROM (
            SELECT 
                id,
                ROW_NUMBER() OVER (
                    PARTITION BY cafe_id, category 
                    ORDER BY name
                ) as row_num
            FROM public.menu_items
        ) sub
        WHERE mi.id = sub.id;
        
        RAISE NOTICE '✅ Added display_order column and initialized values';
    ELSE
        RAISE NOTICE '⚠️ display_order column already exists';
    END IF;
END $$;
```

---

## Step 2: Refresh the Menu Organizer

1. **Go to Menu Organizer**
   - Navigate to: `/admin/menu-organizer`
   - Or click "Menu Organizer" from profile dropdown

2. **Refresh the Page**
   - Press `F5` or `Cmd+R` / `Ctrl+R`
   - The menu items should now load without errors

---

## Step 3: Test Drag & Drop

1. **Find a Category with Multiple Items**
   - Look for a category with 2+ items (e.g., "Chicken Starters")

2. **Drag an Item**
   - Click and hold the grip handle (⋮⋮) on the left of an item
   - Drag it up or down within the same category
   - Release to drop

3. **Save Changes**
   - The "Save Changes" button will show a red "!" indicator
   - Click "Save Changes"
   - Wait for success message

4. **Verify**
   - Refresh the page
   - The items should be in the new order

---

## ✅ What Should Work Now

- ✅ Menu items load without errors
- ✅ Items display in categories
- ✅ Drag & drop items within categories
- ✅ Save new order to database
- ✅ Toggle item availability
- ✅ Search items

---

## 🐛 Troubleshooting

### Error: "column menu_items.display_order does not exist"
**Solution**: Run Step 1 (SQL script) first

### Items not saving order
**Solution**: Make sure you clicked "Save Changes" after dragging

### Drag & drop not working
**Solution**: 
- Make sure you're dragging from the grip handle (⋮⋮)
- Make sure you're dragging within the same category
- Check browser console for errors

---

## 📝 Next Features (Coming Soon)

- Drag categories to reorder
- Inline editing (click to edit name/price)
- Create/Edit/Delete items
- Create/Edit/Delete categories
- Preview mode

---

**That's it!** Once you run the SQL script, everything should work. 🎉



