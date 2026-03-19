# 🚚 Delivery System - Business Rules

## 📋 **Key Rules**

### **1. Delivery Riders Only for Off-Campus Cafes**

- ✅ **Off-campus cafes** (`location_scope = 'off_campus'`) → **Delivery riders assigned**
- ❌ **GHS cafes** (`location_scope = 'ghs'`) → **No delivery riders** (delivered by cafe staff to GHS Hostel)

### **2. Delivery Locations**

- **GHS Cafes**: All orders delivered to **GHS Main Gate** (26.8445, 75.5670)
  - No delivery rider needed
  - Cafe staff delivers to GHS Hostel
  
- **Off-Campus Cafes**:
  - GHS users → Deliver to **GHS Main Gate** (delivery rider assigned)
  - Off-campus users → Deliver to **customer address** (delivery rider assigned)

---

## 🔄 **Auto-Assignment Logic**

### **When Orders Get Delivery Riders:**

1. ✅ Order from **off-campus cafe** (`location_scope = 'off_campus'`)
2. ✅ Order status = `'confirmed'`
3. ✅ No rider already assigned

### **When Orders DON'T Get Delivery Riders:**

1. ❌ Order from **GHS cafe** (`location_scope = 'ghs'`)
   - Cafe staff handles delivery to GHS Hostel
   - No rider assignment needed

---

## 📍 **Cafe Coordinates**

### **Which Cafes Need Coordinates?**

- ✅ **Off-campus cafes** → **Need coordinates** (for pickup location)
- ❌ **GHS cafes** → **Don't need coordinates** (not used for delivery rider assignment)

### **Why?**

- Off-campus cafes: Riders need to know where to pick up orders
- GHS cafes: No riders assigned, so coordinates not needed

---

## 🗺️ **Distance Calculation**

### **For Off-Campus Orders:**

```
Distance = Cafe (pickup) → Delivery Location
```

Where:
- **Pickup**: Cafe coordinates (latitude, longitude)
- **Delivery**: 
  - GHS Main Gate (if GHS user)
  - Customer address (if off-campus user)

### **For GHS Orders:**

- No distance calculation needed (no delivery rider)
- Cafe staff delivers to GHS Hostel directly

---

## ✅ **Updated Auto-Assignment Function**

The `trigger_auto_assign_delivery()` function now:
1. Checks if cafe is off-campus
2. Only assigns rider if `location_scope = 'off_campus'`
3. Skips assignment for GHS cafes

---

## 📊 **Summary**

| Cafe Type | Delivery Location | Delivery Rider | Needs Coordinates |
|-----------|------------------|----------------|-------------------|
| **GHS Cafe** | GHS Main Gate | ❌ No | ❌ No |
| **Off-Campus Cafe** | GHS Main Gate or Customer Address | ✅ Yes | ✅ Yes |

---

**This means you only need to add coordinates for OFF-CAMPUS cafes!** 🎯


