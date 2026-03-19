# 🚚 Delivery System - Complete Implementation Plan

## 📋 **Overview**

Building a complete delivery management system with:
- Automatic rider assignment based on location/availability
- Real-time GPS tracking
- Web + Mobile app for delivery riders
- Customer tracking
- Admin management

---

## 🗄️ **Database Schema**

### **1. `delivery_riders` Table**

```sql
CREATE TABLE public.delivery_riders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  vehicle_type TEXT NOT NULL, -- 'bike', 'scooter', 'bicycle'
  vehicle_number TEXT,
  license_number TEXT,
  status rider_status NOT NULL DEFAULT 'offline', -- 'available', 'busy', 'offline'
  current_latitude NUMERIC,
  current_longitude NUMERIC,
  last_location_update TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  total_earnings DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TYPE rider_status AS ENUM ('available', 'busy', 'offline');
```

### **2. `delivery_assignments` Table**

```sql
CREATE TABLE public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE RESTRICT,
  status assignment_status NOT NULL DEFAULT 'assigned', -- 'assigned', 'accepted', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled'
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  delivery_proof_image_url TEXT,
  estimated_delivery_time TIMESTAMPTZ,
  actual_delivery_time TIMESTAMPTZ,
  -- Geo-based earnings breakdown
  distance_km NUMERIC,
  base_earnings NUMERIC DEFAULT 25.00, -- ₹20-₹30 within 3 km
  distance_surge NUMERIC DEFAULT 0, -- ₹10 per km after 3 km
  delivery_fee NUMERIC DEFAULT 0, -- Based on order value (₹30/₹20/₹9/₹0)
  peak_bonus NUMERIC DEFAULT 0, -- ₹5 during peak hours
  total_earnings NUMERIC NOT NULL DEFAULT 25.00, -- Total calculated earnings
  is_peak_hour BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TYPE assignment_status AS ENUM ('assigned', 'accepted', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled');
```

### **3. `delivery_tracking` Table**

```sql
CREATE TABLE public.delivery_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  accuracy NUMERIC,
  heading NUMERIC,
  speed NUMERIC,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### **4. `delivery_earnings` Table**

```sql
CREATE TABLE public.delivery_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id UUID NOT NULL REFERENCES public.delivery_riders(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  earnings_type TEXT NOT NULL, -- 'delivery', 'bonus', 'penalty'
  description TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'cancelled'
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### **5. Update `orders` Table**

Add delivery-related fields:
```sql
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivery_rider_id UUID REFERENCES public.delivery_riders(id) ON DELETE SET NULL;
```

### **6. Update `cafes` Table**

Add coordinates for pickup location:
```sql
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS latitude NUMERIC,
ADD COLUMN IF NOT EXISTS longitude NUMERIC;
```

---

## 🔄 **Auto-Assignment Logic**

### **Function: `auto_assign_delivery_rider`**

```sql
CREATE OR REPLACE FUNCTION auto_assign_delivery_rider(p_order_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_cafe RECORD;
  v_rider RECORD;
  v_assignment_id UUID;
  v_distance NUMERIC;
  v_min_distance NUMERIC := 999999;
  v_selected_rider_id UUID;
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get cafe details (pickup location)
  SELECT * INTO v_cafe FROM cafes WHERE id = v_order.cafe_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cafe not found';
  END IF;
  
  -- Find nearest available rider
  FOR v_rider IN 
    SELECT * FROM delivery_riders 
    WHERE status = 'available' 
      AND is_active = true
      AND current_latitude IS NOT NULL 
      AND current_longitude IS NOT NULL
  LOOP
    -- Calculate distance (Haversine formula)
    v_distance := (
      6371 * acos(
        cos(radians(v_cafe.latitude)) * 
        cos(radians(v_rider.current_latitude)) * 
        cos(radians(v_rider.current_longitude) - radians(v_cafe.longitude)) + 
        sin(radians(v_cafe.latitude)) * 
        sin(radians(v_rider.current_latitude))
      )
    );
    
    IF v_distance < v_min_distance THEN
      v_min_distance := v_distance;
      v_selected_rider_id := v_rider.id;
    END IF;
  END LOOP;
  
  -- If no rider found, return error
  IF v_selected_rider_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'message', 'No available riders found'
    );
  END IF;
  
  -- Create assignment
  INSERT INTO delivery_assignments (
    order_id,
    rider_id,
    status,
    estimated_delivery_time
  ) VALUES (
    p_order_id,
    v_selected_rider_id,
    'assigned',
    v_order.estimated_delivery
  )
  RETURNING id INTO v_assignment_id;
  
  -- Update order
  UPDATE orders
  SET 
    delivery_rider_id = v_selected_rider_id,
    delivery_assigned_at = now()
  WHERE id = p_order_id;
  
  -- Update rider status to busy
  UPDATE delivery_riders
  SET status = 'busy'
  WHERE id = v_selected_rider_id;
  
  -- Return success
  RETURN json_build_object(
    'success', true,
    'assignment_id', v_assignment_id,
    'rider_id', v_selected_rider_id,
    'distance_km', v_min_distance
  );
END;
$$;
```

### **Trigger: Auto-assign on Order Confirmation**

```sql
CREATE OR REPLACE FUNCTION trigger_auto_assign_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Auto-assign when order is confirmed
  IF NEW.status = 'confirmed' AND OLD.status != 'confirmed' THEN
    -- Only assign if not already assigned
    IF NEW.delivery_rider_id IS NULL THEN
      PERFORM auto_assign_delivery_rider(NEW.id);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_assign_delivery_trigger
AFTER UPDATE ON orders
FOR EACH ROW
WHEN (NEW.status = 'confirmed' AND OLD.status != 'confirmed')
EXECUTE FUNCTION trigger_auto_assign_delivery();
```

---

## 📱 **Features Breakdown**

### **Delivery Rider Portal (Web + Mobile)**

#### **1. Authentication**
- Login with phone/email
- OTP verification
- Session management

#### **2. Dashboard**
- **Active Deliveries**: List of assigned/accepted orders
- **Order Details**: Customer info, address, items, instructions
- **Status Updates**: Accept → Picked Up → In Transit → Delivered
- **Navigation**: Google Maps integration
- **Customer Contact**: Call/message buttons
- **Earnings**: Today's earnings, total earnings
- **Availability Toggle**: Available/Busy/Offline

#### **3. Real-Time Tracking**
- Send GPS location every 30 seconds when "in_transit"
- Background location updates (mobile app)
- Map view of current location

#### **4. Order Management**
- **Accept/Reject**: Accept or reject assigned orders
- **Pick Up**: Mark order as picked up from cafe
- **Start Delivery**: Mark as "in_transit", start GPS tracking
- **Deliver**: Mark as delivered, upload photo proof
- **Failed Delivery**: Mark as failed with reason

#### **5. Earnings**
- View today's earnings
- View total earnings
- View earnings history
- Payment status (pending/paid)

---

### **Customer View**

#### **1. Order Tracking**
- See assigned delivery rider
- Real-time map view of rider location
- Estimated delivery time
- Status updates (assigned → picked up → in transit → delivered)

#### **2. Contact**
- Call delivery rider
- Message delivery rider (WhatsApp)

---

### **Cafe Dashboard Integration**

#### **1. Delivery Status**
- See assigned delivery rider
- See rider location on map
- Contact rider
- Delivery status updates

---

### **Admin Dashboard**

#### **1. Rider Management**
- Add/edit riders
- View all riders
- Activate/deactivate riders
- View rider performance

#### **2. Delivery Management**
- View all active deliveries
- Manually assign/reassign deliveries
- View delivery history
- Analytics

#### **3. Earnings Management**
- View rider earnings
- Mark earnings as paid
- Generate payment reports

---

## 🛠️ **Technical Implementation**

### **1. Database Setup**
- Create all tables
- Create functions
- Create triggers
- Set up RLS policies

### **2. Backend Functions**
- Auto-assignment function
- Location update function
- Status update functions
- Earnings calculation

### **3. Frontend Components**

#### **Web Portal**
- `DeliveryRiderDashboard.tsx` - Main dashboard
- `ActiveDeliveries.tsx` - List of active orders
- `OrderDetails.tsx` - Order details view
- `MapView.tsx` - Google Maps integration
- `EarningsDashboard.tsx` - Earnings view

#### **Mobile App (Capacitor)**
- Same components as web
- Native features:
  - GPS tracking (background)
  - Camera (photo proof)
  - Push notifications
  - Phone dialer
  - SMS/WhatsApp

### **4. Real-Time Updates**
- Supabase Realtime subscriptions
- Location updates every 30 seconds
- Status change notifications

### **5. Maps Integration**
- Google Maps API
- Directions API
- Geocoding API

---

## 📊 **Order Flow**

```
Order Placed
    ↓
Order Status: 'received'
    ↓
Cafe Confirms Order → Status: 'confirmed'
    ↓
[TRIGGER] Auto-assign to nearest available rider
    ↓
Rider receives notification
    ↓
Rider accepts → Status: 'accepted'
    ↓
Rider picks up from cafe → Status: 'picked_up'
    ↓
Rider starts delivery → Status: 'in_transit' (GPS tracking starts)
    ↓
Rider arrives at customer → Status: 'arrived' (optional)
    ↓
Rider delivers → Status: 'delivered' (photo proof uploaded)
    ↓
Order Status: 'completed'
    ↓
Rider status: 'available' (ready for next order)
    ↓
Earnings credited: ₹25
```

---

## 🔐 **RLS Policies**

### **Delivery Riders**
- Riders can view/edit their own profile
- Riders can view their own assignments
- Riders can update their own location
- Riders can update their own status

### **Delivery Assignments**
- Riders can view their own assignments
- Customers can view assignments for their orders
- Cafes can view assignments for their orders
- Admins can view all assignments

### **Delivery Tracking**
- Riders can insert their own location updates
- Customers can view tracking for their orders
- Admins can view all tracking

---

## 📝 **Rider Registration**

### **Initial Setup (2 Riders)**
- Admin creates rider accounts manually
- Required info:
  - Name
  - Phone
  - Email
  - Vehicle type
  - Vehicle number (optional)
  - License number (optional)

### **Future: Self-Registration**
- Riders can sign up
- Admin approves
- Document upload (license, vehicle papers)

---

## 💰 **Earnings Model** (Dynamic Geo-Based)

See `docs/DELIVERY_PRICING_MODEL.md` for complete details.

### **Summary**:
- **Base Earnings**: ₹20-₹30 within 3 km radius
- **Distance Surge**: ₹10 per km after 3 km
- **Delivery Fee**: Based on order value (₹30/₹20/₹9/₹0)
- **Peak Bonus**: ₹5 during peak hours (lunch, dinner, late night)
- **Total Earnings**: Base + Surge + Delivery Fee + Peak Bonus
- **Target Daily Earnings**: ₹1,000-₹1,400 per rider

### **Earnings Credited**: When order status = 'delivered'
### **Payment Status**: 
  - 'pending' - Not yet paid
  - 'paid' - Paid to rider
  - 'cancelled' - Cancelled (no payment)

---

## 🗺️ **Location Handling**

### **Cafe Locations (Pickup)**
- Add latitude/longitude to cafes table
- Use for distance calculation
- Display on map

### **Customer Locations (Delivery)**
- On-campus: Use block coordinates (predefined)
- Off-campus: Use `delivery_latitude`/`delivery_longitude` from order
- Geocode addresses if needed

### **Rider Locations**
- GPS from mobile device
- Update every 30 seconds when active
- Store in `delivery_tracking` table

---

## 🚀 **Implementation Phases**

### **Phase 1: Core System** (Week 1)
- ✅ Database schema
- ✅ Auto-assignment function
- ✅ Basic rider management
- ✅ Web portal (basic)

### **Phase 2: Tracking & Maps** (Week 2)
- ✅ Real-time location tracking
- ✅ Google Maps integration
- ✅ Customer tracking view
- ✅ Status updates

### **Phase 3: Mobile App** (Week 3)
- ✅ Capacitor setup
- ✅ Native features (GPS, camera)
- ✅ Push notifications
- ✅ Background location updates

### **Phase 4: Advanced Features** (Week 4)
- ✅ Photo proof of delivery
- ✅ Earnings dashboard
- ✅ Analytics
- ✅ Admin management

---

## ✅ **Next Steps**

1. **Create database schema** (tables, functions, triggers)
2. **Add cafe coordinates** (latitude/longitude)
3. **Create rider accounts** (2 riders initially)
4. **Build web portal** (delivery rider dashboard)
5. **Integrate auto-assignment** (trigger on order confirmation)
6. **Add Google Maps** (directions, tracking)
7. **Set up mobile app** (Capacitor)
8. **Test end-to-end flow**

---

**Ready to start building?** 🚀

