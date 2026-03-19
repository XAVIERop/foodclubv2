# 🗺️ Manual Cafe Coordinates Guide

## ⚠️ **API Issue**

The Google Maps API returned `REQUEST_DENIED`. This usually means:
- Geocoding API is not enabled for your API key
- API key has restrictions that block the request
- API key needs billing enabled

**Solution:** Use manual method below (it's actually faster for 19 cafes!)

---

## 📝 **Manual Method (Recommended)**

### **Step 1: Get Coordinates from Google Maps**

For each cafe:

1. **Open Google Maps** (maps.google.com)
2. **Search:** "Cafe Name Manipal University Jaipur" (e.g., "COOK HOUSE Manipal University Jaipur")
3. **Right-click on the location** → "What's here?"
4. **Copy coordinates** - You'll see something like: `26.8432, 75.5659`
   - First number = **latitude** (26.XXXX)
   - Second number = **longitude** (75.XXXX)

### **Step 2: Update in Database**

**Option A: Update one at a time** (easiest):
```sql
UPDATE public.cafes
SET latitude = 26.8432, longitude = 75.5659
WHERE name = 'COOK HOUSE';
```

**Option B: Bulk update** (use the template):
- Open `scripts/manual_add_cafe_coordinates.sql`
- Replace all `26.XXXX` with actual latitudes
- Replace all `75.XXXX` with actual longitudes
- Run the script

---

## 🎯 **Quick Start**

1. **Open Google Maps**
2. **Search for first cafe** (e.g., "COOK HOUSE Manipal University Jaipur")
3. **Get coordinates** (right-click → "What's here?")
4. **Update in Supabase:**

```sql
UPDATE public.cafes
SET latitude = YOUR_LAT, longitude = YOUR_LNG
WHERE name = 'COOK HOUSE';
```

5. **Repeat for all 19 cafes**

---

## 📋 **Cafe List**

You need coordinates for these 19 cafes:

1. Amor
2. Banna's Chowki
3. BG The Food Cart
4. CHATKARA
5. COOK HOUSE
6. Dev Sweets & Snacks
7. Dialog
8. FOOD COURT
9. Grabit
10. Koko'ro
11. Let's Go Live
12. Mini Meals
13. Munch Box
14. New York Pizzeria
15. Pizza Bakers
16. Punjabi Tadka
17. STARDOM Café & Lounge
18. Taste of India
19. The Kitchen & Curry

---

## ✅ **After Adding Coordinates**

Run this to verify:
```sql
SELECT name, latitude, longitude 
FROM public.cafes 
WHERE is_active = true 
ORDER BY name;
```

All should show coordinates (not NULL).

---

## 🚀 **Pro Tip**

**For testing, you only need 1 cafe with coordinates!**

Start with one cafe (e.g., COOK HOUSE), add its coordinates, create 1 rider, and test auto-assignment. Then add the rest later.

---

**Start with one cafe to test, then add the rest!** 🎯


