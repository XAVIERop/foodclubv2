# 💰 Delivery Pricing Model - Geo-Based Dynamic Earnings

## 📊 **Earnings Structure**

### **1. Base Earnings (Within 3 km)**
- **Range**: ₹20-₹30 per order
- **Zone**: Core delivery radius (3 km from cafe)
- **Delivery Time**: 10-18 minutes
- **Fuel Cost**: Low
- **Order Density**: High

### **2. Distance-Based Surge (Beyond 3 km)**
- **Surge Fee**: ₹10 per extra km after 3 km
- **Calculation**: `(distance_km - 3) * 10`
- **Examples**:
  - 4.2 km → +₹12 surge (1.2 km × ₹10)
  - 6 km → +₹30 surge (3 km × ₹10)
  - 8 km → +₹50 surge (5 km × ₹10)

### **3. Order Value-Based Delivery Fee**
| Order Value | Delivery Fee | Notes |
|-------------|--------------|-------|
| ₹0-199 | ₹30 | Good base compensation |
| ₹200-499 | ₹20 | Still profitable |
| ₹500-999 | ₹9 | Larger orders → higher profit |
| ₹1000+ | Free (₹0) | Encourages bulk orders |

### **4. Peak-Hour / Late-Night Bonus**
- **Bonus**: ₹5 per order
- **Applies**: During peak hours or late-night shifts
- **Purpose**: Offsets risk, fuel, time during high-demand periods

---

## 🧮 **Earnings Calculation Formula**

```
Total Earnings = Base Earnings + Distance Surge + Delivery Fee + Peak Bonus

Where:
- Base Earnings = ₹20-₹30 (within 3 km) or ₹0 (beyond 3 km, replaced by surge)
- Distance Surge = (distance_km - 3) × ₹10 (if distance > 3 km)
- Delivery Fee = Based on order value (₹30/₹20/₹9/₹0)
- Peak Bonus = ₹5 (if peak hour/late night)
```

### **Example Calculations**

#### **Example 1: Short Distance, Low Value, Peak Hour**
- Distance: 2.5 km (within 3 km)
- Order Value: ₹150
- Peak Hour: Yes
- **Calculation**:
  - Base: ₹25 (within 3 km)
  - Surge: ₹0 (within 3 km)
  - Delivery Fee: ₹30 (order < ₹200)
  - Peak Bonus: ₹5
  - **Total: ₹60**

#### **Example 2: Long Distance, High Value, Regular Hour**
- Distance: 6 km (beyond 3 km)
- Order Value: ₹600
- Peak Hour: No
- **Calculation**:
  - Base: ₹0 (beyond 3 km, replaced by surge)
  - Surge: ₹30 ((6 - 3) × ₹10)
  - Delivery Fee: ₹9 (order ₹500-999)
  - Peak Bonus: ₹0
  - **Total: ₹39**

#### **Example 3: Very Long Distance, Medium Value, Peak Hour**
- Distance: 8 km (beyond 3 km)
- Order Value: ₹350
- Peak Hour: Yes
- **Calculation**:
  - Base: ₹0 (beyond 3 km)
  - Surge: ₹50 ((8 - 3) × ₹10)
  - Delivery Fee: ₹20 (order ₹200-499)
  - Peak Bonus: ₹5
  - **Total: ₹75**

---

## 📍 **Distance Calculation**

### **Pickup Location**
- **Source**: Cafe coordinates (latitude, longitude)
- **From**: `cafes` table

### **Delivery Location**
- **On-Campus**: Block coordinates (B1, B2, etc.)
- **Off-Campus**: `delivery_latitude`, `delivery_longitude` from `orders` table
- **Geocoding**: If address provided, geocode to get coordinates

### **Distance Formula (Haversine)**
```sql
distance_km = (
  6371 * acos(
    cos(radians(pickup_lat)) * 
    cos(radians(delivery_lat)) * 
    cos(radians(delivery_lng) - radians(pickup_lng)) + 
    sin(radians(pickup_lat)) * 
    sin(radians(delivery_lat))
  )
)
```

---

## ⏰ **Peak Hours Definition**

### **Peak Hours** (₹5 bonus applies)
- **Lunch**: 12:00 PM - 2:00 PM
- **Dinner**: 7:00 PM - 9:00 PM
- **Late Night**: 10:00 PM - 12:00 AM

### **Regular Hours** (No bonus)
- All other times

---

## 💵 **Rider Daily Earnings Profile**

### **Target Range**: ₹1,000 - ₹1,400/day

### **Breakdown**:
- **Orders per day**: 20-30 orders
- **Average earnings per order**: ₹40-₹50
- **Peak bonuses**: ₹5 × 10-15 orders = ₹50-₹75
- **Surge fees**: Varies based on distance

### **Why This Works**:
1. **Short-range deliveries dominate** → Low fuel cost
2. **Surge fees make long deliveries profitable** → No losses
3. **Peak bonuses add guaranteed upside** → Rewards tough shifts
4. **Predictable and fair** → Better than Zomato/Swiggy

---

## 🗄️ **Database Updates**

### **Update `delivery_assignments` Table**

```sql
ALTER TABLE public.delivery_assignments
ADD COLUMN IF NOT EXISTS distance_km NUMERIC,
ADD COLUMN IF NOT EXISTS base_earnings NUMERIC DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS distance_surge NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS peak_bonus NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_earnings NUMERIC NOT NULL DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS is_peak_hour BOOLEAN DEFAULT false;
```

### **Update Earnings Calculation**

The `earnings` field should be calculated as:
```sql
total_earnings = base_earnings + distance_surge + delivery_fee + peak_bonus
```

---

## 🔧 **Function: Calculate Delivery Earnings**

```sql
CREATE OR REPLACE FUNCTION calculate_delivery_earnings(
  p_order_id UUID,
  p_distance_km NUMERIC,
  p_order_value NUMERIC,
  p_order_time TIMESTAMPTZ
)
RETURNS JSON
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_base_earnings NUMERIC;
  v_distance_surge NUMERIC := 0;
  v_delivery_fee NUMERIC;
  v_peak_bonus NUMERIC := 0;
  v_total_earnings NUMERIC;
  v_is_peak_hour BOOLEAN;
  v_hour INTEGER;
BEGIN
  -- Determine if peak hour
  v_hour := EXTRACT(HOUR FROM p_order_time);
  v_is_peak_hour := (
    (v_hour >= 12 AND v_hour < 14) OR  -- Lunch: 12-2 PM
    (v_hour >= 19 AND v_hour < 21) OR  -- Dinner: 7-9 PM
    (v_hour >= 22 AND v_hour < 24)     -- Late night: 10 PM-12 AM
  );
  
  -- Calculate base earnings and surge
  IF p_distance_km <= 3 THEN
    -- Within 3 km: base earnings (random between ₹20-₹30, or use average ₹25)
    v_base_earnings := 25.00;
    v_distance_surge := 0;
  ELSE
    -- Beyond 3 km: no base, surge fee applies
    v_base_earnings := 0;
    v_distance_surge := (p_distance_km - 3) * 10;
  END IF;
  
  -- Calculate delivery fee based on order value
  IF p_order_value < 200 THEN
    v_delivery_fee := 30.00;
  ELSIF p_order_value < 500 THEN
    v_delivery_fee := 20.00;
  ELSIF p_order_value < 1000 THEN
    v_delivery_fee := 9.00;
  ELSE
    v_delivery_fee := 0.00;  -- Free delivery for ₹1000+
  END IF;
  
  -- Calculate peak bonus
  IF v_is_peak_hour THEN
    v_peak_bonus := 5.00;
  ELSE
    v_peak_bonus := 0.00;
  END IF;
  
  -- Calculate total
  v_total_earnings := v_base_earnings + v_distance_surge + v_delivery_fee + v_peak_bonus;
  
  -- Return breakdown
  RETURN json_build_object(
    'base_earnings', v_base_earnings,
    'distance_surge', v_distance_surge,
    'delivery_fee', v_delivery_fee,
    'peak_bonus', v_peak_bonus,
    'total_earnings', v_total_earnings,
    'is_peak_hour', v_is_peak_hour,
    'distance_km', p_distance_km
  );
END;
$$;
```

---

## 🔄 **Updated Auto-Assignment Function**

The `auto_assign_delivery_rider` function should:
1. Calculate distance from cafe to customer
2. Calculate earnings using `calculate_delivery_earnings`
3. Store all earnings breakdown in assignment
4. Assign to nearest available rider

---

## 📊 **Earnings Display**

### **Rider Dashboard**
Show breakdown:
- Base Earnings: ₹25
- Distance Surge: ₹30 (3 km extra)
- Delivery Fee: ₹20
- Peak Bonus: ₹5
- **Total: ₹80**

### **Admin Dashboard**
- View earnings breakdown per delivery
- Analytics: Average earnings, surge frequency, peak hour impact

---

## ✅ **Key Benefits**

1. **Fair Compensation**: Riders earn based on actual work (distance, time)
2. **Profitable Long Deliveries**: Surge fees prevent losses
3. **Peak Hour Rewards**: ₹5 bonus incentivizes tough shifts
4. **Predictable Income**: ₹1,000-₹1,400/day target
5. **Better Than Competitors**: More transparent and fair than Zomato/Swiggy

---

**This pricing model ensures profitability and rider satisfaction!** 💰


