# 💎 New Points System Implementation

**Status:** Database migration ready, checkout integration pending

---

## ✅ **What's Done**

### **Database Migration** (`scripts/reset_and_implement_new_points_system.sql`)

1. **Reset all existing points to 0**
2. **Added expiry support:**
   - `expiry_date` column to `cafe_loyalty_transactions`
   - Index for expiry queries
3. **Added redemption support:**
   - `points_redeemed` column to `orders` table
   - `original_total_amount` column (for points calculation)
4. **New functions created:**
   - `calculate_points_earned()` - 5 points per ₹100
   - `get_available_points()` - Non-expired balance with expiry info
   - `redeem_points()` - FIFO redemption
   - `award_points()` - Award with 7-day expiry
   - `expire_old_points()` - Daily cleanup
   - `check_expiring_points()` - Find points expiring in 3 days
5. **Updated trigger:**
   - `handle_cafe_loyalty_order_completion()` - Awards points on completion

---

## 📋 **What Needs to Be Done**

### **Phase 1: Database Migration** (Ready to run)
- [ ] Run migration script: `scripts/reset_and_implement_new_points_system.sql`
- [ ] Verify all functions created
- [ ] Test points earning on order completion
- [ ] Test points redemption

### **Phase 2: Checkout Integration** (Next step)

**Files to modify:**
- `src/pages/Checkout.tsx`

**Changes needed:**

1. **Fetch available points:**
   ```typescript
   // Call get_available_points(user_id, cafe_id)
   // Returns: { total_points, earliest_expiry, days_until_expiry }
   ```

2. **Display points in checkout:**
   ```tsx
   <div className="points-section">
     <h3>💎 Your Points</h3>
     <p>Available: {points} points (₹{points})</p>
     <p>Earliest expiry: {daysUntilExpiry} days</p>
     <Switch 
       checked={usePoints}
       onCheckedChange={handleTogglePoints}
     />
   </div>
   ```

3. **Points toggle logic:**
   ```typescript
   const handleTogglePoints = (checked: boolean) => {
     if (checked) {
       // Use available points (max = order total)
       const pointsToUse = Math.min(availablePoints, orderTotal);
       setPointsUsed(pointsToUse);
       // Hide cash payment
       setShowCashPayment(false);
     } else {
       setPointsUsed(0);
       setShowCashPayment(true);
     }
   };
   ```

4. **Payment restriction:**
   ```typescript
   // If pointsUsed > 0, hide Cash on Delivery
   {!pointsUsed && (
     <PaymentOption value="cod">Cash on Delivery</PaymentOption>
   )}
   <PaymentOption value="razorpay">Razorpay</PaymentOption>
   <PaymentOption value="phonepe">PhonePe</PaymentOption>
   ```

5. **Order creation:**
   ```typescript
   // When creating order, include points_redeemed
   const orderData = {
     ...otherData,
     points_redeemed: pointsUsed,
     original_total_amount: orderTotalBeforeDiscounts
   };
   ```

6. **After payment success:**
   ```typescript
   // Call redeem_points if points were used
   if (pointsUsed > 0) {
     await redeemPoints(userId, cafeId, orderId, pointsUsed);
   }
   ```

### **Phase 3: Points History Page** (Optional)

**New page:** `src/pages/PointsHistory.tsx`

**Features:**
- Show all points transactions per cafe
- Filter by cafe
- Show expiry dates
- Show earning/redemption history

### **Phase 4: Expiry Notifications** (Important)

**Implementation:**
1. **Create cron job** (Supabase Edge Function or pg_cron):
   ```sql
   -- Run daily at 9 AM IST
   SELECT * FROM check_expiring_points();
   ```

2. **Send notifications:**
   - Use existing notification system
   - Email/push notification: "Your X points expire in 3 days at [Cafe Name]"

3. **Notification content:**
   ```
   Subject: Your points are expiring soon!
   
   Hi [User],
   
   You have [X] points expiring in 3 days at [Cafe Name].
   Use them now to get ₹[X] off your next order!
   
   [Link to cafe menu]
   ```

### **Phase 5: Points Display on Cafe Cards** (Optional)

**Files to modify:**
- `src/components/EnhancedCafeCard.tsx`
- `src/components/HorizontalCafeCard.tsx`

**Display:**
```tsx
{availablePoints > 0 && (
  <Badge>You have {availablePoints} points here</Badge>
)}
```

---

## 🔧 **API Functions**

### **Get Available Points**
```typescript
const { data, error } = await supabase.rpc('get_available_points', {
  p_user_id: userId,
  p_cafe_id: cafeId
});

// Returns: { total_points, earliest_expiry, days_until_expiry }
```

### **Redeem Points**
```typescript
const { data, error } = await supabase.rpc('redeem_points', {
  p_user_id: userId,
  p_cafe_id: cafeId,
  p_order_id: orderId,
  p_points_to_redeem: pointsToUse
});
```

---

## 📊 **Points Calculation Examples**

| Order Amount | Points Earned | Value |
|--------------|--------------|-------|
| ₹50          | 2            | ₹2    |
| ₹100         | 5            | ₹5    |
| ₹150         | 7            | ₹7    |
| ₹200         | 10           | ₹10   |
| ₹250         | 12           | ₹12   |

**Formula:** `FLOOR((amount / 100) * 5)`

---

## ⚠️ **Important Notes**

### **Expiry Logic:**
- Points expire 7 days after earning
- Expiry tracked per transaction
- FIFO redemption (oldest points used first)
- Expired points automatically excluded from balance

### **Redemption Rules:**
- No minimum redemption
- Partial redemption allowed
- Max redemption = order total (can't use more than order value)
- Points + online payment only (no cash)

### **Payment Restriction:**
- If `points_used > 0` → Hide Cash on Delivery
- Show only: Razorpay, PhonePe
- User must pay remaining amount online

### **Points Calculation:**
- Based on `original_total_amount` (before discounts)
- Calculated when order status = 'completed'
- Not affected by offers/discounts

---

## 🧪 **Testing Checklist**

### **Points Earning:**
- [ ] Order ₹100 → Earns 5 points
- [ ] Order ₹150 → Earns 7 points (floor)
- [ ] Order ₹50 → Earns 2 points
- [ ] Points awarded only after order = 'completed'
- [ ] Points calculated on original amount (before discounts)

### **Points Redemption:**
- [ ] Can redeem partial points (e.g., 10 points on ₹50 order)
- [ ] Can redeem full order (e.g., 50 points on ₹50 order)
- [ ] Cannot redeem more than order total
- [ ] FIFO works (oldest points used first)
- [ ] Expired points not available for redemption

### **Payment Restriction:**
- [ ] Cash hidden when points used
- [ ] Only online payment options shown
- [ ] Can use points + Razorpay
- [ ] Can use points + PhonePe

### **Expiry:**
- [ ] Points expire after 7 days
- [ ] Expired points excluded from balance
- [ ] Expiry notifications sent 3 days before

---

## 🚀 **Next Steps**

1. **Run database migration** (ready)
2. **Implement checkout integration** (Phase 2)
3. **Test points earning and redemption**
4. **Set up expiry notifications** (Phase 4)
5. **Add points history page** (Phase 3 - optional)

---

## 📝 **Migration Instructions**

```bash
# Run migration script
psql $DATABASE_URL -f scripts/reset_and_implement_new_points_system.sql

# Or via Supabase Dashboard:
# 1. Go to SQL Editor
# 2. Copy contents of reset_and_implement_new_points_system.sql
# 3. Run query
```

---

**Ready to implement checkout integration!** 🎯


**Status:** Database migration ready, checkout integration pending

---

## ✅ **What's Done**

### **Database Migration** (`scripts/reset_and_implement_new_points_system.sql`)

1. **Reset all existing points to 0**
2. **Added expiry support:**
   - `expiry_date` column to `cafe_loyalty_transactions`
   - Index for expiry queries
3. **Added redemption support:**
   - `points_redeemed` column to `orders` table
   - `original_total_amount` column (for points calculation)
4. **New functions created:**
   - `calculate_points_earned()` - 5 points per ₹100
   - `get_available_points()` - Non-expired balance with expiry info
   - `redeem_points()` - FIFO redemption
   - `award_points()` - Award with 7-day expiry
   - `expire_old_points()` - Daily cleanup
   - `check_expiring_points()` - Find points expiring in 3 days
5. **Updated trigger:**
   - `handle_cafe_loyalty_order_completion()` - Awards points on completion

---

## 📋 **What Needs to Be Done**

### **Phase 1: Database Migration** (Ready to run)
- [ ] Run migration script: `scripts/reset_and_implement_new_points_system.sql`
- [ ] Verify all functions created
- [ ] Test points earning on order completion
- [ ] Test points redemption

### **Phase 2: Checkout Integration** (Next step)

**Files to modify:**
- `src/pages/Checkout.tsx`

**Changes needed:**

1. **Fetch available points:**
   ```typescript
   // Call get_available_points(user_id, cafe_id)
   // Returns: { total_points, earliest_expiry, days_until_expiry }
   ```

2. **Display points in checkout:**
   ```tsx
   <div className="points-section">
     <h3>💎 Your Points</h3>
     <p>Available: {points} points (₹{points})</p>
     <p>Earliest expiry: {daysUntilExpiry} days</p>
     <Switch 
       checked={usePoints}
       onCheckedChange={handleTogglePoints}
     />
   </div>
   ```

3. **Points toggle logic:**
   ```typescript
   const handleTogglePoints = (checked: boolean) => {
     if (checked) {
       // Use available points (max = order total)
       const pointsToUse = Math.min(availablePoints, orderTotal);
       setPointsUsed(pointsToUse);
       // Hide cash payment
       setShowCashPayment(false);
     } else {
       setPointsUsed(0);
       setShowCashPayment(true);
     }
   };
   ```

4. **Payment restriction:**
   ```typescript
   // If pointsUsed > 0, hide Cash on Delivery
   {!pointsUsed && (
     <PaymentOption value="cod">Cash on Delivery</PaymentOption>
   )}
   <PaymentOption value="razorpay">Razorpay</PaymentOption>
   <PaymentOption value="phonepe">PhonePe</PaymentOption>
   ```

5. **Order creation:**
   ```typescript
   // When creating order, include points_redeemed
   const orderData = {
     ...otherData,
     points_redeemed: pointsUsed,
     original_total_amount: orderTotalBeforeDiscounts
   };
   ```

6. **After payment success:**
   ```typescript
   // Call redeem_points if points were used
   if (pointsUsed > 0) {
     await redeemPoints(userId, cafeId, orderId, pointsUsed);
   }
   ```

### **Phase 3: Points History Page** (Optional)

**New page:** `src/pages/PointsHistory.tsx`

**Features:**
- Show all points transactions per cafe
- Filter by cafe
- Show expiry dates
- Show earning/redemption history

### **Phase 4: Expiry Notifications** (Important)

**Implementation:**
1. **Create cron job** (Supabase Edge Function or pg_cron):
   ```sql
   -- Run daily at 9 AM IST
   SELECT * FROM check_expiring_points();
   ```

2. **Send notifications:**
   - Use existing notification system
   - Email/push notification: "Your X points expire in 3 days at [Cafe Name]"

3. **Notification content:**
   ```
   Subject: Your points are expiring soon!
   
   Hi [User],
   
   You have [X] points expiring in 3 days at [Cafe Name].
   Use them now to get ₹[X] off your next order!
   
   [Link to cafe menu]
   ```

### **Phase 5: Points Display on Cafe Cards** (Optional)

**Files to modify:**
- `src/components/EnhancedCafeCard.tsx`
- `src/components/HorizontalCafeCard.tsx`

**Display:**
```tsx
{availablePoints > 0 && (
  <Badge>You have {availablePoints} points here</Badge>
)}
```

---

## 🔧 **API Functions**

### **Get Available Points**
```typescript
const { data, error } = await supabase.rpc('get_available_points', {
  p_user_id: userId,
  p_cafe_id: cafeId
});

// Returns: { total_points, earliest_expiry, days_until_expiry }
```

### **Redeem Points**
```typescript
const { data, error } = await supabase.rpc('redeem_points', {
  p_user_id: userId,
  p_cafe_id: cafeId,
  p_order_id: orderId,
  p_points_to_redeem: pointsToUse
});
```

---

## 📊 **Points Calculation Examples**

| Order Amount | Points Earned | Value |
|--------------|--------------|-------|
| ₹50          | 2            | ₹2    |
| ₹100         | 5            | ₹5    |
| ₹150         | 7            | ₹7    |
| ₹200         | 10           | ₹10   |
| ₹250         | 12           | ₹12   |

**Formula:** `FLOOR((amount / 100) * 5)`

---

## ⚠️ **Important Notes**

### **Expiry Logic:**
- Points expire 7 days after earning
- Expiry tracked per transaction
- FIFO redemption (oldest points used first)
- Expired points automatically excluded from balance

### **Redemption Rules:**
- No minimum redemption
- Partial redemption allowed
- Max redemption = order total (can't use more than order value)
- Points + online payment only (no cash)

### **Payment Restriction:**
- If `points_used > 0` → Hide Cash on Delivery
- Show only: Razorpay, PhonePe
- User must pay remaining amount online

### **Points Calculation:**
- Based on `original_total_amount` (before discounts)
- Calculated when order status = 'completed'
- Not affected by offers/discounts

---

## 🧪 **Testing Checklist**

### **Points Earning:**
- [ ] Order ₹100 → Earns 5 points
- [ ] Order ₹150 → Earns 7 points (floor)
- [ ] Order ₹50 → Earns 2 points
- [ ] Points awarded only after order = 'completed'
- [ ] Points calculated on original amount (before discounts)

### **Points Redemption:**
- [ ] Can redeem partial points (e.g., 10 points on ₹50 order)
- [ ] Can redeem full order (e.g., 50 points on ₹50 order)
- [ ] Cannot redeem more than order total
- [ ] FIFO works (oldest points used first)
- [ ] Expired points not available for redemption

### **Payment Restriction:**
- [ ] Cash hidden when points used
- [ ] Only online payment options shown
- [ ] Can use points + Razorpay
- [ ] Can use points + PhonePe

### **Expiry:**
- [ ] Points expire after 7 days
- [ ] Expired points excluded from balance
- [ ] Expiry notifications sent 3 days before

---

## 🚀 **Next Steps**

1. **Run database migration** (ready)
2. **Implement checkout integration** (Phase 2)
3. **Test points earning and redemption**
4. **Set up expiry notifications** (Phase 4)
5. **Add points history page** (Phase 3 - optional)

---

## 📝 **Migration Instructions**

```bash
# Run migration script
psql $DATABASE_URL -f scripts/reset_and_implement_new_points_system.sql

# Or via Supabase Dashboard:
# 1. Go to SQL Editor
# 2. Copy contents of reset_and_implement_new_points_system.sql
# 3. Run query
```

---

**Ready to implement checkout integration!** 🎯








