# Commission and Distance-Based Delivery Charges Implementation

## ✅ What's Been Implemented

### 1. Database Changes
- **Added `commission_amount` column** to `orders` table (default: 0)
- **Added `delivery_distance_km` column** to `orders` table (nullable)
- **Updated `create_order_with_items` function** to accept `p_commission_amount` and `p_delivery_distance_km` parameters

### 2. Frontend Utilities
- **Created `src/utils/distanceUtils.ts`** with:
  - `calculateDistanceKm()` - Haversine formula for distance calculation
  - `calculateDeliveryChargeByDistance()` - Distance-based delivery charges (₹25/₹40/₹60)
  - `calculateCommission()` - 10% commission for off-campus cafes

### 3. Checkout Page Updates
- **Distance calculation**: Real-time calculation when delivery coordinates are available
- **Delivery charges**:
  - GHS cafes: Fixed ₹10
  - Off-campus cafes: Distance-based (₹25 < 3km, ₹40 for 3-5km, ₹60 for 5-8km)
- **Commission calculation**: 10% of order total (excluding delivery) for off-campus cafes
- **Order creation**: Passes commission and distance to database function

---

## 📋 SQL Scripts to Run

Run these scripts in order:

### 1. Add Columns to Orders Table
```bash
# Run in Supabase SQL Editor
scripts/add_commission_and_distance_tracking.sql
```

### 2. Update Order Creation Function
```bash
# Run in Supabase SQL Editor
scripts/update_order_function_commission_distance.sql
```

---

## 🧮 Business Logic

### Commission Calculation
- **Applies to**: All orders from off-campus cafes (`location_scope = 'off_campus'`)
- **Rate**: 10% of order total (items + GST, excluding delivery charge)
- **Formula**: `commission = (finalTotal + cgst + sgst - referralDiscount) * 0.1`

### Delivery Charges
- **GHS Cafes**: Fixed ₹10 (regardless of distance)
- **Off-Campus Cafes**: Distance-based
  - < 3km: ₹25
  - 3-5km: ₹40
  - 5-8km: ₹60
  - > 8km: ₹60 (default)

### Distance Calculation
- **Method**: Haversine formula (great-circle distance)
- **Source**: Cafe coordinates (`cafes.latitude`, `cafes.longitude`)
- **Destination**: Customer delivery coordinates (`delivery_latitude`, `delivery_longitude`)
- **Calculated**: Real-time at checkout when coordinates are available

---

## 🔍 How It Works

### 1. At Checkout
1. User selects delivery address (for off-campus cafes)
2. System calculates distance from cafe to delivery location
3. System calculates delivery charge based on distance
4. System calculates commission (10% for off-campus cafes)
5. All values are displayed in the order summary

### 2. Order Creation
1. Order is created with `commission_amount` and `delivery_distance_km`
2. These values are stored in the `orders` table
3. Can be used for reporting and analytics

---

## 📊 Data Tracking

### Commission Tracking
- Stored in `orders.commission_amount`
- Indexed for fast queries: `idx_orders_commission`
- Can be used for:
  - Commission reports
  - Payout calculations
  - Revenue analytics

### Distance Tracking
- Stored in `orders.delivery_distance_km`
- Indexed for fast queries: `idx_orders_delivery_distance`
- Can be used for:
  - Delivery analytics
  - Route optimization
  - Delivery time estimation

---

## 🧪 Testing Checklist

- [ ] Run SQL scripts in Supabase
- [ ] Test GHS cafe order (should show ₹10 delivery, ₹0 commission)
- [ ] Test off-campus cafe order with distance < 3km (should show ₹25 delivery, 10% commission)
- [ ] Test off-campus cafe order with distance 3-5km (should show ₹40 delivery, 10% commission)
- [ ] Test off-campus cafe order with distance 5-8km (should show ₹60 delivery, 10% commission)
- [ ] Verify commission is calculated correctly (10% of order total excluding delivery)
- [ ] Verify distance is stored in database
- [ ] Verify commission is stored in database

---

## 📝 Notes

- **Commission applies to all order types** (delivery, dine-in, takeaway) from off-campus cafes
- **Distance calculation requires**:
  - Cafe coordinates (`cafes.latitude`, `cafes.longitude`)
  - Customer delivery coordinates (`delivery_latitude`, `delivery_longitude`)
- **If coordinates are missing**, system falls back to default delivery charges
- **Commission is calculated on order total excluding delivery charge** (as per business requirement)


