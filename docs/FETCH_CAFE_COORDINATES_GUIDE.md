# 🗺️ Fetch Cafe Coordinates - Quick Guide

## 🚀 **Option 1: Automatic (Using Google Maps API)** ⭐ **Recommended**

Since you have a Google Maps API key, use the automated script:

### **Steps:**

1. **Set your API key:**
   ```bash
   export GOOGLE_MAPS_API_KEY=your_actual_api_key_here
   ```

2. **Install dependencies (if needed):**
   ```bash
   npm install axios
   ```

3. **Run the script:**
   ```bash
   node scripts/fetch_cafe_coordinates.js
   ```

4. **The script will:**
   - Fetch coordinates for all 19 cafes
   - Generate SQL file: `scripts/generated_cafe_coordinates.sql`
   - Show results in a table

5. **Run the generated SQL:**
   - Copy contents of `scripts/generated_cafe_coordinates.sql`
   - Paste in Supabase SQL Editor
   - Run it

**Done!** All cafes will have coordinates.

---

## 📝 **Option 2: Manual (One by One)**

If you prefer to do it manually:

1. **Open Google Maps**
2. **Search for each cafe** (e.g., "COOK HOUSE Manipal University Jaipur")
3. **Right-click on location** → "What's here?"
4. **Copy coordinates** (lat, lng)
5. **Update in database:**

```sql
UPDATE public.cafes
SET latitude = 26.XXXX, longitude = 75.XXXX
WHERE name = 'Cafe Name';
```

**Repeat for all 19 cafes.**

---

## 🔧 **Option 3: Bulk Update Template**

Use `scripts/bulk_add_cafe_coordinates.sql` - it has:
- Ready-to-use UPDATE statements for each cafe
- Bulk update template (CASE statement)
- Verification queries

Just replace the `26.XXXX` and `75.XXXX` with actual coordinates.

---

## ⚡ **Quick Start (Recommended)**

**Just run the automated script:**

```bash
export GOOGLE_MAPS_API_KEY=your_key
node scripts/fetch_cafe_coordinates.js
```

Then run the generated SQL file in Supabase. **That's it!**

---

## 📋 **After Adding Coordinates**

1. **Verify:**
   ```sql
   SELECT name, latitude, longitude 
   FROM public.cafes 
   WHERE is_active = true;
   ```

2. **All should show coordinates** (not NULL)

3. **Test auto-assignment:**
   - Run `scripts/test_auto_assignment.sql`
   - Should show ✅ for cafes with coordinates

---

**Use Option 1 (automated script) - it's the fastest!** 🚀


