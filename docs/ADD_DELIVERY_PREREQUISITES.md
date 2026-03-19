# 🚚 Add Delivery System Prerequisites

## ⚠️ **Missing Prerequisites**

The test shows you need:
- ❌ Cafe coordinates (latitude/longitude)
- ❌ Delivery rider accounts

---

## 📍 **Step 1: Add Cafe Coordinates**

### **Quick Method:**

1. **Open Google Maps**
2. **Search for each cafe**
3. **Right-click on location** → "What's here?"
4. **Copy coordinates** (lat, lng)
5. **Update in database:**

```sql
UPDATE public.cafes
SET 
  latitude = 26.8432,  -- Your actual latitude
  longitude = 75.5659   -- Your actual longitude
WHERE name = 'Cafe Name';
```

### **Use the Script:**

Run `scripts/add_cafe_coordinates.sql` - it shows:
- Which cafes need coordinates
- Template for updating
- How to bulk update multiple cafes

---

## 👤 **Step 2: Create Delivery Rider Accounts**

### **Quick Method (Test Riders):**

Run this to create 2 test riders:

```sql
-- Rider 1
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active
) VALUES (
  'Rider 1',
  '+919876543210',
  'rider1@mujfoodclub.in',
  'bike',
  'offline',
  true
);

-- Rider 2
INSERT INTO public.delivery_riders (
  full_name,
  phone,
  email,
  vehicle_type,
  status,
  is_active
) VALUES (
  'Rider 2',
  '+919876543211',
  'rider2@mujfoodclub.in',
  'scooter',
  'offline',
  true
);
```

### **Make Riders Available:**

After creating, set them as available with a location:

```sql
UPDATE public.delivery_riders
SET 
  status = 'available',
  current_latitude = 26.8432,   -- Near MUJ
  current_longitude = 75.5659,
  last_location_update = now()
WHERE full_name IN ('Rider 1', 'Rider 2');
```

### **Use the Script:**

Run `scripts/create_delivery_rider_account.sql` - it has:
- Templates for creating riders
- Options for linking to auth users
- Quick setup for 2 test riders

---

## ✅ **After Adding Prerequisites**

1. **Run test again:**
   ```sql
   -- Run scripts/test_auto_assignment.sql
   ```

2. **Should show:**
   - ✅ Cafes with coordinates
   - ✅ Riders available
   - ✅ System ready for testing

---

## 🎯 **Priority Order**

1. **Add at least 1 cafe with coordinates** (for testing)
2. **Create at least 1 rider account** (for testing)
3. **Set rider status to 'available'** with location
4. **Test auto-assignment**

Once basic testing works, add all cafes and riders.

---

**Start with Step 1: Add cafe coordinates!**

