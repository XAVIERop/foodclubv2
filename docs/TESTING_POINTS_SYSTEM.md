# Testing the Loyalty Points System

## Quick Test Guide

### Step 1: Get Your User ID and Cafe ID

Run these queries in Supabase SQL Editor:

```sql
-- Get your user ID
SELECT id, email, full_name FROM profiles WHERE email = 'your-email@muj.manipal.edu';

-- Get a cafe ID (choose any cafe)
SELECT id, name FROM cafes LIMIT 10;
```

### Step 2: Create Test Points

Use the `scripts/create_test_points.sql` file, or run this directly:

```sql
-- Replace USER_UUID and CAFE_UUID with actual values from Step 1
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID'::UUID,
  'YOUR_CAFE_UUID'::UUID,
  'earned',
  100,  -- 100 points = ₹100
  NOW() + INTERVAL '7 days'
);

-- Update points summary
INSERT INTO cafe_loyalty_points (user_id, cafe_id, points, total_spent, loyalty_level)
VALUES ('YOUR_USER_UUID'::UUID, 'YOUR_CAFE_UUID'::UUID, 100, 0, 1)
ON CONFLICT (user_id, cafe_id) 
DO UPDATE SET points = cafe_loyalty_points.points + 100;
```

### Step 3: Test Points Display

1. **Log in** to your account (the one you created points for)
2. **Go to checkout** for the cafe where you created points
3. **Add items** to cart (minimum ₹100 to see points work)
4. **Look for the Points Section**:
   - Should appear in the Payment Method section
   - Shows: "Available: 100 points (₹100)"
   - Has a checkbox to "Use X points"

### Step 4: Test Points Usage

1. **Check the "Use points" checkbox**
2. **Observe**:
   - COD payment option should disappear
   - Only Razorpay/PhonePe should be available
   - Bill summary should show "Points Redeemed: -₹X"
   - Final amount should be reduced by points used
3. **Place order** with points
4. **Verify**:
   - Order is created successfully
   - Points are deducted from your balance
   - Remaining amount is charged via online payment

### Step 5: Test Points Earning

1. **Place a regular order** (without using points) for ₹200+
2. **Mark order as "completed"** in POS dashboard
3. **Check points**:
   - Should earn: ₹200 ÷ 100 × 5 = 10 points
   - Points expire in 7 days
4. **Verify in checkout**:
   - New points should appear
   - Expiry date should show correctly

### Step 6: Test Points Expiry Warning

Create points that expire soon:

```sql
-- Create points expiring in 2 days (should show warning)
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID'::UUID,
  'YOUR_CAFE_UUID'::UUID,
  'earned',
  50,
  NOW() + INTERVAL '2 days'  -- Expires in 2 days
);
```

Then check checkout - you should see: "⚠️ Points expiring soon!"

## Where Points Are Shown

### Checkout Page
- **Location**: Payment Method section (Step 3)
- **Condition**: Only shows if:
  - User is logged in
  - User has points for that specific cafe
  - Points > 0
- **Display**: Purple/blue gradient box with:
  - Gift icon
  - Available points count
  - Expiry information
  - Toggle checkbox

### Bill Summary
- **Mobile**: Shows "Points Redeemed: -₹X" in the breakdown
- **Desktop**: Shows "Points Redeemed: -₹X" in the order summary

## Points Rules

1. **Earning**: 5 points per ₹100 spent (on original amount, before discounts)
2. **Value**: 1 point = ₹1
3. **Expiry**: 7 days from earning
4. **Cafe-specific**: Points earned at Cafe A can only be used at Cafe A
5. **Redemption**: 
   - No minimum redemption
   - Partial redemption allowed
   - Must use online payment (Razorpay/PhonePe) when using points
   - Cannot combine points with cash (COD)
6. **Awarded**: Only after order is marked "completed"

## Troubleshooting

### Points not showing?
- Check if user is logged in
- Verify points exist: `SELECT * FROM cafe_loyalty_points WHERE user_id = 'YOUR_UUID';`
- Check if points are expired: `SELECT * FROM cafe_loyalty_transactions WHERE user_id = 'YOUR_UUID' AND expiry_date > NOW();`
- Verify you're on checkout for the correct cafe

### Points not deducting?
- Check browser console for errors
- Verify `redeem_points` RPC function exists
- Check order was created successfully
- Verify `points_redeemed` column in orders table

### Points not earning?
- Verify order is marked "completed"
- Check `handle_cafe_loyalty_order_completion` trigger exists
- Verify `original_total_amount` is set correctly
- Check `award_points` function is working


## Quick Test Guide

### Step 1: Get Your User ID and Cafe ID

Run these queries in Supabase SQL Editor:

```sql
-- Get your user ID
SELECT id, email, full_name FROM profiles WHERE email = 'your-email@muj.manipal.edu';

-- Get a cafe ID (choose any cafe)
SELECT id, name FROM cafes LIMIT 10;
```

### Step 2: Create Test Points

Use the `scripts/create_test_points.sql` file, or run this directly:

```sql
-- Replace USER_UUID and CAFE_UUID with actual values from Step 1
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID'::UUID,
  'YOUR_CAFE_UUID'::UUID,
  'earned',
  100,  -- 100 points = ₹100
  NOW() + INTERVAL '7 days'
);

-- Update points summary
INSERT INTO cafe_loyalty_points (user_id, cafe_id, points, total_spent, loyalty_level)
VALUES ('YOUR_USER_UUID'::UUID, 'YOUR_CAFE_UUID'::UUID, 100, 0, 1)
ON CONFLICT (user_id, cafe_id) 
DO UPDATE SET points = cafe_loyalty_points.points + 100;
```

### Step 3: Test Points Display

1. **Log in** to your account (the one you created points for)
2. **Go to checkout** for the cafe where you created points
3. **Add items** to cart (minimum ₹100 to see points work)
4. **Look for the Points Section**:
   - Should appear in the Payment Method section
   - Shows: "Available: 100 points (₹100)"
   - Has a checkbox to "Use X points"

### Step 4: Test Points Usage

1. **Check the "Use points" checkbox**
2. **Observe**:
   - COD payment option should disappear
   - Only Razorpay/PhonePe should be available
   - Bill summary should show "Points Redeemed: -₹X"
   - Final amount should be reduced by points used
3. **Place order** with points
4. **Verify**:
   - Order is created successfully
   - Points are deducted from your balance
   - Remaining amount is charged via online payment

### Step 5: Test Points Earning

1. **Place a regular order** (without using points) for ₹200+
2. **Mark order as "completed"** in POS dashboard
3. **Check points**:
   - Should earn: ₹200 ÷ 100 × 5 = 10 points
   - Points expire in 7 days
4. **Verify in checkout**:
   - New points should appear
   - Expiry date should show correctly

### Step 6: Test Points Expiry Warning

Create points that expire soon:

```sql
-- Create points expiring in 2 days (should show warning)
INSERT INTO cafe_loyalty_transactions (
  user_id,
  cafe_id,
  transaction_type,
  points,
  expiry_date
) VALUES (
  'YOUR_USER_UUID'::UUID,
  'YOUR_CAFE_UUID'::UUID,
  'earned',
  50,
  NOW() + INTERVAL '2 days'  -- Expires in 2 days
);
```

Then check checkout - you should see: "⚠️ Points expiring soon!"

## Where Points Are Shown

### Checkout Page
- **Location**: Payment Method section (Step 3)
- **Condition**: Only shows if:
  - User is logged in
  - User has points for that specific cafe
  - Points > 0
- **Display**: Purple/blue gradient box with:
  - Gift icon
  - Available points count
  - Expiry information
  - Toggle checkbox

### Bill Summary
- **Mobile**: Shows "Points Redeemed: -₹X" in the breakdown
- **Desktop**: Shows "Points Redeemed: -₹X" in the order summary

## Points Rules

1. **Earning**: 5 points per ₹100 spent (on original amount, before discounts)
2. **Value**: 1 point = ₹1
3. **Expiry**: 7 days from earning
4. **Cafe-specific**: Points earned at Cafe A can only be used at Cafe A
5. **Redemption**: 
   - No minimum redemption
   - Partial redemption allowed
   - Must use online payment (Razorpay/PhonePe) when using points
   - Cannot combine points with cash (COD)
6. **Awarded**: Only after order is marked "completed"

## Troubleshooting

### Points not showing?
- Check if user is logged in
- Verify points exist: `SELECT * FROM cafe_loyalty_points WHERE user_id = 'YOUR_UUID';`
- Check if points are expired: `SELECT * FROM cafe_loyalty_transactions WHERE user_id = 'YOUR_UUID' AND expiry_date > NOW();`
- Verify you're on checkout for the correct cafe

### Points not deducting?
- Check browser console for errors
- Verify `redeem_points` RPC function exists
- Check order was created successfully
- Verify `points_redeemed` column in orders table

### Points not earning?
- Verify order is marked "completed"
- Check `handle_cafe_loyalty_order_completion` trigger exists
- Verify `original_total_amount` is set correctly
- Check `award_points` function is working








