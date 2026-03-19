# Recovering Missing Order from Successful Razorpay Payment

## Problem
Payment was successful through Razorpay, but no order record exists in the database. This happens when:
1. Payment succeeds
2. Order creation fails (network error, validation error, etc.)
3. Payment is recorded but order is not

## Step 1: Find the Orphaned Payment

Run this query to find the payment transaction:

```sql
-- Find recent successful Razorpay payments without orders
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.status as payment_status,
  pt.created_at as payment_created_at,
  pt.paid_at,
  pt.gateway_response->>'cafeName' as cafe_name,
  pt.gateway_response->'notes'->>'customerName' as customer_name,
  pt.gateway_response->'notes'->>'customerPhone' as customer_phone,
  pt.gateway_response->'notes'->>'customerEmail' as customer_email,
  p.full_name as user_name,
  p.phone as user_phone,
  o.id as order_exists
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.created_at >= NOW() - INTERVAL '24 hours'
  AND o.id IS NULL
ORDER BY pt.created_at DESC;
```

Or use the script: `scripts/find_kitchen_curry_missing_order.sql`

## Step 2: Get Order Details

You need to collect:
1. **Cafe ID** - From cafe name in gateway_response or by querying cafes table
2. **Order Items** - This is the tricky part. Options:
   - Check if customer has browser sessionStorage (unlikely after time passes)
   - Ask customer what they ordered
   - Check if there's any other log/storage
3. **Delivery Details** - Block, address, order type (delivery/dine-in/takeaway)
4. **Customer Details** - Name, phone (might be in gateway_response)

## Step 3: Recover the Order

Once you have all details, you can create the order manually:

```sql
-- Example recovery (replace with actual values)
SELECT order_number
FROM create_order_with_items(
  p_user_id := 'USER_ID_FROM_PAYMENT',
  p_cafe_id := 'CAFE_ID_HERE',
  p_order_number := NULL, -- Auto-generate
  p_total_amount := AMOUNT_FROM_PAYMENT,
  p_delivery_block := 'BLOCK_HERE', -- e.g., 'B1', 'DINE_IN', 'TAKEAWAY'
  p_order_items := '[{"menu_item_id": "...", "quantity": 1, "price": 100}]'::jsonb,
  p_order_type := 'delivery', -- or 'dine_in' or 'takeaway'
  p_table_number := NULL, -- Only for dine_in
  p_delivery_address := NULL, -- For off-campus delivery
  p_delivery_latitude := NULL,
  p_delivery_longitude := NULL,
  p_delivery_notes := NULL,
  p_customer_name := 'CUSTOMER_NAME',
  p_phone_number := 'CUSTOMER_PHONE',
  p_payment_method := 'razorpay',
  p_points_earned := 0,
  p_referral_code_used := NULL,
  p_discount_amount := 0,
  p_team_member_credit := 0,
  p_estimated_delivery := NOW() + INTERVAL '30 minutes'
);

-- Then link the payment transaction to the new order
UPDATE payment_transactions
SET order_id = (SELECT id FROM orders WHERE order_number = 'ORDER_NUMBER_FROM_ABOVE')
WHERE id = 'TRANSACTION_ID_FROM_STEP_1';

-- Update order payment status
UPDATE orders
SET payment_status = 'paid',
    payment_method = 'razorpay'
WHERE id = (SELECT id FROM orders WHERE order_number = 'ORDER_NUMBER_FROM_ABOVE');
```

## Prevention: Fix the Payment Flow

The root cause is that orders are created AFTER payment. This should be fixed to:
1. Create order BEFORE payment (with `payment_status='pending'`)
2. Update `payment_status` to 'paid' after payment success
3. Cancel order if payment fails

This prevents orphaned payments.









