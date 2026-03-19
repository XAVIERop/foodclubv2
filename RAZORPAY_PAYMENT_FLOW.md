# Razorpay Payment Flow - Complete Implementation

## ✅ Payment Flow Logic

### **Correct Flow:**
```
1. User selects Razorpay payment method
2. Order is created with:
   - status: 'received'
   - payment_status: 'pending' ⚠️
   - payment_method: 'razorpay'
3. Razorpay payment modal opens
4. User completes payment
5. Payment is verified (via handler or webhook)
6. payment_status is updated to 'paid' ✅
7. ONLY THEN can cafe process the order (status → 'confirmed' → 'preparing' → etc.)
```

---

## 🔒 **Payment Status Enforcement**

### **Orders with `payment_status = 'pending'`:**
- ❌ **CANNOT** be moved from 'received' status
- ❌ **CANNOT** be confirmed, prepared, or processed
- ✅ **CAN** be cancelled
- ✅ **CAN** be viewed in POS dashboard

### **Orders with `payment_status = 'paid'`:**
- ✅ **CAN** be processed normally
- ✅ **CAN** move through all statuses: received → confirmed → preparing → ready → on_the_way → completed

---

## 📝 **Implementation Details**

### **1. Order Creation (`create_order_with_items` function)**
- **Razorpay/PhonePe orders**: `payment_status = 'pending'`
- **COD orders**: `payment_status = 'paid'` (payment on delivery)

### **2. Payment Verification**
Payment status is updated to `'paid'` in these scenarios:

#### **a) Frontend Payment Handler** (`razorpayService.ts`)
- When user completes payment in Razorpay modal
- Calls `razorpay-verify-payment` Edge Function
- Updates `payment_status = 'paid'`

#### **b) Webhook** (`razorpay-webhook` Edge Function)
- When Razorpay sends `payment.authorized` or `payment.captured` event
- Updates `payment_status = 'paid'`
- This is the **primary** method (most reliable)

#### **c) Payment Callback Page** (`PaymentCallback.tsx`)
- When user is redirected after payment
- Verifies payment status
- Updates `payment_status = 'paid'` if payment successful

### **3. Order Processing Protection**

#### **POS Dashboard** (`POSDashboard.tsx`)
- Checks `payment_status` before allowing status updates
- Blocks status changes if `payment_status = 'pending'`
- Shows error: "Payment Pending - Please wait for payment confirmation"

#### **Cafe Dashboard** (`CafeDashboard.tsx`)
- Same protection as POS Dashboard
- Prevents processing unpaid orders

---

## 🧪 **Testing Checklist**

### **Test 1: Order Creation**
- [ ] Place order with Razorpay payment
- [ ] Verify order has `payment_status = 'pending'`
- [ ] Verify order has `status = 'received'`

### **Test 2: Payment Processing**
- [ ] Complete payment in Razorpay modal
- [ ] Verify `payment_status` changes to `'paid'`
- [ ] Check webhook receives payment event

### **Test 3: Order Processing Protection**
- [ ] Try to confirm order with `payment_status = 'pending'`
- [ ] Verify error message appears
- [ ] Verify order status does NOT change

### **Test 4: After Payment Confirmation**
- [ ] After payment is confirmed (`payment_status = 'paid'`)
- [ ] Try to confirm order
- [ ] Verify order can now be processed normally

### **Test 5: COD Orders**
- [ ] Place order with COD payment
- [ ] Verify `payment_status = 'paid'` immediately
- [ ] Verify order can be processed without waiting

---

## 🔧 **Files Modified**

1. **`scripts/update_order_function_payment_status.sql`**
   - Updates `create_order_with_items` function
   - Sets `payment_status` based on `payment_method`

2. **`src/pages/POSDashboard.tsx`**
   - Added payment status check in `updateOrderStatus`
   - Blocks processing if `payment_status = 'pending'`

3. **`src/pages/CafeDashboard.tsx`**
   - Added payment status check in `updateOrderStatus`
   - Blocks processing if `payment_status = 'pending'`

4. **`supabase/functions/razorpay-verify-payment/index.ts`**
   - Already updates `payment_status = 'paid'` ✅

5. **`supabase/functions/razorpay-webhook/index.ts`**
   - Already updates `payment_status = 'paid'` ✅

---

## ⚠️ **Important Notes**

1. **Webhook is Primary**: The webhook is the most reliable way to confirm payment. The frontend handler is a backup.

2. **Order Status vs Payment Status**:
   - `status`: Order processing status (received, confirmed, preparing, etc.)
   - `payment_status`: Payment confirmation status (pending, paid, failed, refunded)

3. **COD Orders**: Cash on Delivery orders have `payment_status = 'paid'` immediately since payment happens on delivery.

4. **Failed Payments**: If payment fails, `payment_status` remains `'pending'` or becomes `'failed'`. Order cannot be processed.

---

## 🚀 **Next Steps**

1. **Run the SQL script**: Execute `scripts/update_order_function_payment_status.sql` in Supabase SQL Editor

2. **Test the flow**: Place a test order with Razorpay and verify the complete flow

3. **Monitor webhooks**: Check Razorpay dashboard webhook logs to ensure events are being received

4. **Check logs**: Monitor Edge Function logs for payment verification

---

## ✅ **Success Criteria**

- ✅ Orders with Razorpay payment start with `payment_status = 'pending'`
- ✅ Orders cannot be processed until payment is confirmed
- ✅ Payment confirmation updates `payment_status = 'paid'`
- ✅ After payment confirmation, orders can be processed normally
- ✅ COD orders work normally (no blocking)


