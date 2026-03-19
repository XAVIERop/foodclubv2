# 📍 Delivery Location Logic

## 🎯 **Key Points**

1. **No Block Deliveries**: All GHS users get delivery at **GHS Main Gate** (single pickup point)
2. **Cafe Locations**: All cafes are on Google Maps - we'll get coordinates
3. **Operating Hours**: 11 AM - 11 PM
4. **Peak Hours**: Need clarification (within 11 AM - 11 PM)

---

## 📍 **Delivery Locations**

### **Pickup Location (Cafe)**
- **Source**: Cafe coordinates from Google Maps
- **Storage**: `cafes.latitude`, `cafes.longitude`
- **Action**: Need to add coordinates to cafes table

### **Delivery Location (Customer)**
- **GHS Users**: Always **GHS Main Gate** (single location)
  - Need GHS Main Gate coordinates
  - All GHS orders → same delivery point
- **Off-Campus Users**: Use `delivery_latitude`, `delivery_longitude` from order
  - Geocode address if needed

---

## 🗺️ **Distance Calculation**

### **For GHS Orders**
```
Distance = Cafe → GHS Main Gate
```

### **For Off-Campus Orders**
```
Distance = Cafe → Customer Address (from order)
```

---

## ⏰ **Peak Hours**

**Operating Hours**: 11 AM - 11 PM

**Peak Hours** (₹5 bonus applies):
- **GHS Main Gate Coordinates**: `26.8445, 75.5670` (MUJ Main Gate)
- **All GHS Orders**: Delivery location = GHS Main Gate (single point)
- **Peak Hours**: Need clarification - Are all hours 11 AM - 11 PM peak, or specific times?

---

## 📊 **Updated Logic**

### **Order Flow**
1. Customer places order
2. If GHS user → Delivery location = GHS Main Gate
3. If off-campus → Delivery location = provided address
4. Calculate distance: Cafe → Delivery Location
5. Calculate earnings based on distance + order value + peak hours
6. Auto-assign to nearest available rider

---

## 🔧 **Implementation Notes**

1. **GHS Main Gate Coordinates**: Need to add to system
2. **Cafe Coordinates**: Fetch from Google Maps or add manually
3. **Peak Hours Logic**: Update based on clarification
4. **Distance Calculation**: Always cafe → delivery location (GHS gate or customer address)

---

**Ready to implement once peak hours are clarified!**

