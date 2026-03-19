# Fix Payment Flow to Prevent Orphaned Payments

## Problem
Currently, orders are created **AFTER** payment succeeds. If order creation fails, payment succeeds but no order exists.

## Solution
Create orders **BEFORE** payment with `payment_status='pending'`, then update to 'paid' after payment succeeds.

## Changes Required

### 1. Razorpay Flow (Checkout.tsx)
**Current Flow:**
```
1. Initiate payment with orderId='pending'
2. Payment succeeds
3. Create order in onSuccess callback ❌ (fails if order creation fails)
```

**New Flow:**
```
1. Create order with payment_status='pending'
2. Initiate payment with real order_id
3. Update payment_status='paid' after payment succeeds
4. Cancel order if payment fails
```

### 2. PhonePe Flow (Checkout.tsx)
Same fix needed - create order before payment.

### 3. Payment Callback (PaymentCallback.tsx)
Update to handle orders that already exist (just update payment_status).

### 4. Webhooks
Already handle updating payment_status - no changes needed.

## Implementation Steps

1. ✅ Update Checkout.tsx - Razorpay flow
2. ✅ Update Checkout.tsx - PhonePe flow  
3. ✅ Update PaymentCallback.tsx
4. ✅ Update razorpayService.ts to accept real order_id
5. ✅ Add order cancellation on payment failure
6. ✅ Test the flow









