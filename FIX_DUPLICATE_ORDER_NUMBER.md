# Fix: Duplicate Order Number Race Condition

## Problem
Error: `duplicate key value violates unique constraint "orders_order_number_key"`

**Root Cause:** Order numbers were generated in the frontend before order creation, creating a race condition:
1. User A calls `generate_daily_order_number` → gets "PIZ000001"
2. User B calls `generate_daily_order_number` → gets "PIZ000001" (same number, because User A hasn't inserted yet)
3. User A calls `create_order_with_items` with "PIZ000001" → succeeds
4. User B calls `create_order_with_items` with "PIZ000001" → fails with duplicate key error

---

## Solution
Generate order numbers **atomically inside** the `create_order_with_items` function, within the same database transaction. This prevents race conditions.

---

## Changes Made

### 1. Updated Database Function (`scripts/fix_order_number_race_condition_atomic.sql`)

**Key Changes:**
- Made `p_order_number` parameter **optional** (defaults to `NULL`)
- If `p_order_number` is `NULL` or empty, the function generates it internally using `generate_daily_order_number()`
- Order number generation and order creation happen in the **same transaction**
- Added proper error handling for unique constraint violations

**Function Signature:**
```sql
CREATE OR REPLACE FUNCTION create_order_with_items(
  -- Required parameters
  p_user_id UUID,
  p_cafe_id UUID,
  p_total_amount NUMERIC,
  p_delivery_block TEXT,
  p_order_items JSONB,
  
  -- Optional parameters (including order_number)
  ...
  p_order_number TEXT DEFAULT NULL -- Will be generated if not provided
)
```

### 2. Updated Frontend (`src/pages/Checkout.tsx`)

**Key Changes:**
- Removed frontend order number generation
- Now passes `order_number: null` to the RPC function
- The function generates the order number atomically
- Still receives the generated order number in the response

**Before:**
```typescript
// Generate order number in frontend (RACE CONDITION RISK)
orderNumber = await generateDailyOrderNumber(cartCafeId);
orderData.order_number = orderNumber;
```

**After:**
```typescript
// Let function generate it atomically (NO RACE CONDITION)
orderData.order_number = null;
```

---

## How It Works Now

1. **User places order:**
   - Frontend calls `create_order_with_items` with `p_order_number: null`

2. **Function executes atomically:**
   - Generates order number using `generate_daily_order_number(p_cafe_id)`
   - Inserts order with generated number
   - All in the same database transaction

3. **Result:**
   - No race conditions possible
   - Order number is guaranteed unique
   - Function returns the generated order number

---

## Deployment Steps

### Step 1: Run SQL Script
Execute in Supabase SQL Editor:
```sql
-- Run: scripts/fix_order_number_race_condition_atomic.sql
```

### Step 2: Verify Function
Test the function:
```sql
-- Test with null order_number (should generate automatically)
SELECT create_order_with_items(
  'user-uuid-here',
  'cafe-uuid-here',
  100.00,
  'B1',
  '[{"menu_item_id": "...", "quantity": 1, "unit_price": 100, "total_price": 100}]'::jsonb,
  'delivery',
  NULL, -- table_number
  NULL, -- delivery_address
  NULL, -- delivery_latitude
  NULL, -- delivery_longitude
  NULL, -- delivery_notes
  NULL, -- customer_name
  NULL, -- phone_number
  'cod', -- payment_method
  0, -- points_earned
  NULL, -- referral_code_used
  0, -- discount_amount
  0, -- team_member_credit
  NULL, -- estimated_delivery
  NULL  -- order_number (will be generated)
);
```

### Step 3: Test Frontend
1. Place an order
2. Verify order number is generated correctly
3. Try placing multiple orders simultaneously (should not cause duplicates)

---

## Benefits

✅ **No Race Conditions:** Order number generation is atomic  
✅ **Guaranteed Uniqueness:** Database ensures uniqueness within transaction  
✅ **Simpler Frontend:** No need to generate order numbers in frontend  
✅ **Better Error Handling:** Proper handling of edge cases  

---

## Backward Compatibility

The function still accepts `p_order_number` if provided (for manual orders, POS, etc.), but generates it automatically if not provided. This maintains backward compatibility.

---

## Testing Checklist

- [ ] SQL script executed successfully
- [ ] Function accepts `null` for `p_order_number`
- [ ] Function generates order number when `null` is passed
- [ ] Frontend passes `null` for order number
- [ ] Order creation works correctly
- [ ] Order number is returned in response
- [ ] Multiple simultaneous orders don't cause duplicates
- [ ] Manual orders (POS) still work (if they pass order_number)

---

**The duplicate order number error should now be fixed! 🎉**


