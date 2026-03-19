# 🚚 Batch Delivery System - Operational Plan

## 📋 **Concept**

Instead of real-time assignment, orders are batched into 30-40 minute windows. Riders wait for orders to accumulate, then make one efficient trip picking up from multiple cafes and delivering to multiple locations.

---

## ⏰ **How It Works**

### **Time Windows**
- **Batch Window**: 30-40 minutes
- **Example Schedule**:
  - 11:00 AM - 11:40 AM (Batch 1)
  - 11:40 AM - 12:20 PM (Batch 2)
  - 12:20 PM - 1:00 PM (Batch 3)
  - ... and so on

### **Process Flow**

1. **Order Confirmed** → Order enters current batch window
2. **Cafe Prepares** → Order marked as "ready for pickup"
3. **Batch Closes** → At end of window (e.g., 11:40 AM)
4. **Rider Assigned** → System assigns batch to available rider
5. **Rider Picks Up** → Visits all cafes in batch, picks up all orders
6. **Rider Delivers** → Delivers all orders in optimized route
7. **Batch Complete** → Rider available for next batch

---

## 🎯 **Benefits**

### **Efficiency**
- ✅ One trip, multiple deliveries
- ✅ Less fuel consumption
- ✅ Less time wasted going back and forth
- ✅ Better route optimization

### **Throughput**
- ✅ Handle 5-10 orders per batch (vs 1-2 real-time)
- ✅ 2 riders can handle 20-40 orders per hour (vs 4-8 real-time)
- ✅ Better utilization of rider time

### **Cost Savings**
- ✅ Lower delivery cost per order
- ✅ Higher earnings per hour for riders
- ✅ Better margins for business

---

## 🏗️ **System Design**

### **1. Batch Creation**

**When**: Every 30-40 minutes (configurable)

**What Happens**:
- System groups all "ready" orders from the window
- Groups by cafe (for efficient pickup)
- Groups by delivery location (for efficient delivery)
- Creates a "batch" assignment

**Example**:
```
Batch #123 (11:00 AM - 11:40 AM)
├── Cafe: Amor (2 orders)
│   ├── Order #AMO001 → Deliver to Location A (1.2 km)
│   └── Order #AMO002 → Deliver to Location B (2.1 km)
├── Cafe: Banna's Chowki (1 order)
│   └── Order #BAN001 → Deliver to Location C (1.8 km)
└── Cafe: BG Food Cart (2 orders)
    ├── Order #BGF001 → Deliver to Location A (1.5 km)
    └── Order #BGF002 → Deliver to Location D (2.5 km)
```

### **2. Batch Assignment**

**Criteria**:
- Rider availability
- Rider location (proximity to first cafe)
- Current batch load (if rider already has a batch)

**Assignment Logic**:
1. Find available riders
2. Calculate distance from rider → first cafe in batch
3. Assign to nearest rider
4. If no riders available → Queue batch for next available rider

### **3. Route Optimization**

**Pickup Route**:
- Order cafes by proximity
- Visit cafes in sequence
- Pick up all orders from each cafe

**Delivery Route**:
- Order deliveries by proximity
- Deliver in sequence (closest first)
- Optimize for minimum travel distance

**Example Route**:
```
Rider Location → Cafe Amor (pickup 2 orders) → 
Cafe BG Food Cart (pickup 2 orders) → 
Cafe Banna's Chowki (pickup 1 order) →
Location A (deliver 2 orders) →
Location B (deliver 1 order) →
Location C (deliver 1 order) →
Location D (deliver 1 order)
```

---

## 📱 **Rider Portal Changes**

### **Current Flow** (Real-time)
- See individual assignments
- Accept one at a time
- Deliver one at a time

### **New Flow** (Batching)
- See batch assignments (grouped orders)
- Accept entire batch
- See optimized route
- Pick up all orders in sequence
- Deliver all orders in sequence

### **UI Changes Needed**

1. **Batch View**:
   ```
   Batch #123 (11:00 AM - 11:40 AM)
   ├── 5 orders from 3 cafes
   ├── Estimated earnings: ₹275
   ├── Estimated time: 45 minutes
   └── [Accept Batch] [View Route]
   ```

2. **Active Batch View**:
   ```
   Active Batch #123
   ├── Pickup Progress: 2/3 cafes visited
   ├── Delivery Progress: 0/5 orders delivered
   └── [Mark Picked Up] [Mark Delivered]
   ```

3. **Route Map**:
   - Show all pickup locations
   - Show all delivery locations
   - Show optimized route
   - Navigation integration

---

## 🗄️ **Database Changes**

### **New Table: `delivery_batches`**

```sql
CREATE TABLE delivery_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number TEXT UNIQUE NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ NOT NULL,
  rider_id UUID REFERENCES delivery_riders(id),
  status TEXT NOT NULL, -- 'pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'
  assigned_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  in_transit_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  total_orders INTEGER DEFAULT 0,
  total_earnings NUMERIC(10,2) DEFAULT 0,
  estimated_duration_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **Update `delivery_assignments`**

Add `batch_id` column:
```sql
ALTER TABLE delivery_assignments
ADD COLUMN batch_id UUID REFERENCES delivery_batches(id);
```

### **Batch Assignment Logic**

```sql
-- Function to create batch from ready orders
CREATE FUNCTION create_delivery_batch(
  p_window_start TIMESTAMPTZ,
  p_window_end TIMESTAMPTZ
) RETURNS UUID;

-- Function to assign batch to rider
CREATE FUNCTION assign_batch_to_rider(
  p_batch_id UUID,
  p_rider_id UUID
) RETURNS JSON;
```

---

## ⚙️ **Configuration**

### **Batch Window Settings**

```sql
-- System configuration table
CREATE TABLE delivery_system_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT
);

INSERT INTO delivery_system_config VALUES
  ('batch_window_minutes', '35', 'Duration of each batch window in minutes'),
  ('min_orders_per_batch', '2', 'Minimum orders required to create a batch'),
  ('max_orders_per_batch', '10', 'Maximum orders per batch'),
  ('batch_creation_time', '5', 'Minutes before window end to create batch');
```

---

## 🔄 **Operational Flow**

### **Step 1: Order Confirmed**
- Order status: `confirmed`
- Order enters current batch window
- Order marked as "ready for batching"

### **Step 2: Cafe Prepares Order**
- Cafe marks order as "ready for pickup"
- Order added to batch queue
- System tracks which orders are ready

### **Step 3: Batch Window Closes**
- At 11:40 AM (end of window)
- System creates batch from all ready orders
- Batch status: `pending`
- System assigns batch to available rider

### **Step 4: Rider Accepts Batch**
- Rider sees batch in portal
- Rider accepts entire batch
- Batch status: `assigned`
- All orders in batch assigned to rider

### **Step 5: Rider Picks Up**
- Rider visits cafes in sequence
- Marks each cafe pickup as complete
- When all pickups done → Batch status: `picked_up`

### **Step 6: Rider Delivers**
- Rider follows optimized delivery route
- Marks each delivery as complete
- When all deliveries done → Batch status: `delivered`
- Earnings calculated and recorded

---

## 📊 **Example Scenario**

### **11:00 AM - 11:35 AM Window**

**Orders Confirmed**:
- 11:05 AM: Order #AMO001 from Amor
- 11:12 AM: Order #BAN001 from Banna's Chowki
- 11:18 AM: Order #AMO002 from Amor
- 11:25 AM: Order #BGF001 from BG Food Cart
- 11:30 AM: Order #BGF002 from BG Food Cart

**11:35 AM - Batch Created**:
- Batch #123 created
- 5 orders from 3 cafes
- Assigned to Rider 1 (nearest)

**11:40 AM - Rider Accepts**:
- Rider 1 accepts batch
- Sees route: Amor → BG Food Cart → Banna's Chowki
- Starts pickup

**12:00 PM - All Pickups Done**:
- Rider picked up from all 3 cafes
- Starts delivery route
- Delivers in order: Location A → Location B → Location C → Location D

**12:20 PM - All Deliveries Done**:
- Batch complete
- Rider available for next batch (12:20 PM - 1:00 PM)

---

## 🎯 **Implementation Phases**

### **Phase 1: Basic Batching** (Week 1)
- Create batch table
- Create batch creation function
- Simple batch assignment (nearest rider)
- Basic batch view in portal

### **Phase 2: Route Optimization** (Week 2)
- Add route optimization algorithm
- Show optimized route in portal
- Navigation integration

### **Phase 3: Advanced Features** (Week 3)
- Dynamic batch sizing
- Load balancing between riders
- Batch splitting (if too many orders)
- Real-time batch updates

---

## ❓ **Questions to Consider**

1. **Window Duration**: 30 or 40 minutes? (I suggest 35 minutes)
2. **Minimum Orders**: Create batch even with 1 order, or wait for 2+?
3. **Late Orders**: What if order comes in at 11:39 AM (1 min before window closes)?
4. **Batch Splitting**: If 15 orders in one window, split into 2 batches?
5. **Rider Capacity**: Max orders per batch per rider?

---

## 💡 **Recommendations**

1. **Start with 35-minute windows** (good balance)
2. **Minimum 2 orders per batch** (or create even with 1 if rider available)
3. **Max 8-10 orders per batch** (manageable for one rider)
4. **Allow late orders** (add to batch if within 5 min of window end)
5. **Route optimization** (use Google Maps API or simple distance-based)

---

**What do you think? Should we implement this batching system?**


