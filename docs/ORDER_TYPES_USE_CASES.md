# 📋 Order Types - Use Cases & Delivery System

## 🎯 **Order Type Breakdown**

### **1. User Delivery Orders**

#### **A. GHS User Ordering**

**Scenario 1: GHS User → GHS Cafe**
- User: GHS resident
- Cafe: GHS cafe (`location_scope = 'ghs'`)
- Delivery: GHS Main Gate (26.8445, 75.5670)
- Delivery Method: **Cafe staff delivers** (no delivery rider)
- Batch System: ❌ **NOT included** (cafe staff handles)
- Example: GHS user orders from GHS cafe → Cafe staff delivers to GHS Main Gate

**Scenario 2: GHS User → Off-Campus Cafe**
- User: GHS resident
- Cafe: Off-campus cafe (`location_scope = 'off_campus'`)
- Delivery: GHS Main Gate (26.8445, 75.5670)
- Delivery Method: **Delivery rider delivers**
- Batch System: ✅ **INCLUDED** (rider picks up from off-campus cafe, delivers to GHS Main Gate)
- Example: GHS user orders from Amor → Rider picks up from Amor, delivers to GHS Main Gate

#### **B. Outside User Ordering**

**Scenario: Outside User → Off-Campus Cafe**
- User: Off-campus user
- Cafe: Off-campus cafe (`location_scope = 'off_campus'`)
- Delivery: Customer's address (delivery_latitude, delivery_longitude)
- Delivery Method: **Delivery rider delivers**
- Batch System: ✅ **INCLUDED** (rider picks up from off-campus cafe, delivers to customer address)
- Example: Outside user orders from Banna's Chowki → Rider picks up, delivers to customer's location

**Note**: Outside users typically cannot order from GHS cafes (restricted by location scope)

---

### **2. User Takeaway Orders**

**Any User → Any Cafe**
- User: GHS or Outside user
- Cafe: Any cafe (GHS or off-campus)
- Pickup: Customer collects from cafe
- Delivery Method: **Customer picks up** (no delivery rider)
- Batch System: ❌ **NOT included** (customer picks up themselves)
- Example: User orders takeaway from any cafe → Customer goes to cafe and picks up

---

### **3. User Dine-In Orders & Table Orders**

**These are the SAME thing** - Customer eats at the cafe

**A. Regular Dine-In Order**
- User: Any user
- Cafe: Any cafe
- Method: Customer selects "Dine In" option
- Table: Customer selects table number
- Delivery Method: **Served at table** (no delivery rider)
- Batch System: ❌ **NOT included**

**B. Table Order (QR Code)**
- User: Customer scans QR code at table
- Cafe: Same cafe (table belongs to cafe)
- Method: Order placed via QR code
- Table: Automatically assigned from QR code
- Delivery Method: **Served at table** (no delivery rider)
- Batch System: ❌ **NOT included**

**Note**: Both use `order_type = 'dine_in'` and `delivery_block = 'DINE_IN'`

---

### **4. Cafe Manual Orders (POS System)**

**Cafe staff creates order manually**

**Can be any type:**
- **Manual Delivery Order**: Staff creates delivery order for customer
  - Can be GHS user or Outside user
  - Follows same rules as regular delivery orders
  - Batch System: ✅ **INCLUDED** (if from off-campus cafe)

- **Manual Takeaway Order**: Staff creates takeaway order
  - Customer will pick up
  - Batch System: ❌ **NOT included**

- **Manual Dine-In Order**: Staff creates dine-in order
  - Customer at table
  - Batch System: ❌ **NOT included**

**Key Point**: Manual orders follow the same delivery rules as regular orders

---

## 🚚 **Batch Delivery System - What Gets Batched?**

### ✅ **INCLUDED in Batching:**

1. **GHS User → Off-Campus Cafe (Delivery)**
   - Order from off-campus cafe
   - Delivered to GHS Main Gate
   - Rider assigned via batch system

2. **Outside User → Off-Campus Cafe (Delivery)**
   - Order from off-campus cafe
   - Delivered to customer address
   - Rider assigned via batch system

3. **Manual Delivery Orders (from off-campus cafes)**
   - Created by cafe staff
   - From off-campus cafe
   - Rider assigned via batch system

### ❌ **NOT INCLUDED in Batching:**

1. **GHS User → GHS Cafe (Delivery)**
   - Delivered by cafe staff
   - No rider needed

2. **Takeaway Orders**
   - Customer picks up
   - No delivery needed

3. **Dine-In Orders**
   - Served at table
   - No delivery needed

4. **Table Orders (QR Code)**
   - Same as dine-in
   - No delivery needed

---

## 📊 **Order Type Summary Table**

| Order Type | User Type | Cafe Type | Delivery Location | Delivery Method | Batched? |
|------------|-----------|-----------|------------------|-----------------|----------|
| **Delivery** | GHS | GHS Cafe | GHS Main Gate | Cafe Staff | ❌ No |
| **Delivery** | GHS | Off-Campus | GHS Main Gate | Delivery Rider | ✅ Yes |
| **Delivery** | Outside | Off-Campus | Customer Address | Delivery Rider | ✅ Yes |
| **Takeaway** | Any | Any | Cafe (pickup) | Customer | ❌ No |
| **Dine-In** | Any | Any | Cafe (table) | Cafe Staff | ❌ No |
| **Table Order** | Any | Any | Cafe (table) | Cafe Staff | ❌ No |
| **Manual Delivery** | Any | Off-Campus | Varies | Delivery Rider | ✅ Yes |

---

## 🎯 **Current Batch System Logic**

The batch system currently checks:
```sql
WHERE o.status = 'confirmed'
  AND c.location_scope = 'off_campus'  -- Only off-campus cafes
  AND o.delivery_block::TEXT != 'DINE_IN'  -- Exclude dine-in
  AND o.delivery_block::TEXT != 'TAKEAWAY'  -- Exclude takeaway
```

This correctly includes:
- ✅ GHS user → Off-campus cafe (delivery to GHS Main Gate)
- ✅ Outside user → Off-campus cafe (delivery to address)
- ✅ Manual delivery orders from off-campus cafes

And excludes:
- ❌ GHS user → GHS cafe (cafe staff delivers)
- ❌ Takeaway orders
- ❌ Dine-in orders

---

## ❓ **Questions for You:**

1. **Takeaway Orders**: Should takeaway orders be excluded from batching? (Currently: ✅ Yes - correct)

2. **Dine-In vs Table Order**: You said they should be the same - are they currently handled the same way in the code? (Need to verify)

3. **Manual Orders**: Should manual delivery orders from off-campus cafes be batched? (Currently: ✅ Yes - correct)

4. **GHS Cafe Orders**: GHS users ordering from GHS cafes - these are delivered by cafe staff, not riders. Correct? (Currently: ✅ Yes - correct)

5. **Batch Window**: For delivery orders, should we batch:
   - Only off-campus delivery orders? ✅ (Current)
   - Or also include GHS cafe delivery orders? ❌ (No - cafe staff handles)

---

## 💡 **Recommendations:**

1. **Keep current logic** - It correctly identifies which orders need riders
2. **Verify dine-in = table order** - Make sure both use same `order_type` and `delivery_block`
3. **Add takeaway exclusion** - Ensure `TAKEAWAY` is also excluded (currently only `DINE_IN` is checked)

---

**What do you think? Does this match your understanding of the order types?**


