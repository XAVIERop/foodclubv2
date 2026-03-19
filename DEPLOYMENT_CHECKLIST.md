# 🚀 Payment Gateway Deployment Checklist

## ✅ Pre-Deployment Checklist

### 1. Database Changes
- [ ] **Run SQL Script**: `scripts/add_customer_cancellation_refund_approval.sql`
  - Adds `refund_approval_status` column to `orders` table
  - Updates `cancel_order_with_reason` function
  - Creates `approve_customer_refund` function
  - **Action**: Run in Supabase SQL Editor

### 2. Supabase Edge Functions Deployment
- [ ] **Deploy all 5 Razorpay Edge Functions**:
  ```bash
  supabase functions deploy razorpay-create-order
  supabase functions deploy razorpay-verify-payment
  supabase functions deploy razorpay-webhook
  supabase functions deploy razorpay-check-status
  supabase functions deploy razorpay-refund
  ```
  - **Status**: Check if already deployed in Supabase Dashboard → Edge Functions

### 3. Supabase Edge Functions Secrets
- [ ] **Verify all secrets are set** in Supabase Dashboard:
  - Go to: Settings → Edge Functions → Secrets
  - Required secrets:
    - ✅ `RAZORPAY_KEY_ID` = `[ROTATED_RAZORPAY_KEY_ID]`
    - ✅ `RAZORPAY_KEY_SECRET` = `[ROTATED_RAZORPAY_KEY_SECRET]`
    - ✅ `RAZORPAY_ENV` = `production`
    - ✅ `RAZORPAY_WEBHOOK_SECRET` = (get from Razorpay dashboard after webhook setup)

### 4. Razorpay Webhook Configuration
- [ ] **Configure webhook in Razorpay Dashboard**:
  1. Go to: https://dashboard.razorpay.com → Settings → Webhooks
  2. Add New Webhook
  3. URL: `https://kblazvxfducwviyyiwde.supabase.co/functions/v1/razorpay-webhook`
  4. Events to subscribe:
     - `payment.authorized`
     - `payment.captured`
     - `payment.failed`
     - `refund.created`
     - `refund.processed`
  5. Copy the **Webhook Secret** and add to Supabase as `RAZORPAY_WEBHOOK_SECRET`

### 5. Frontend Environment Variables
- [ ] **Local Development** (`.env.local`):
  ```bash
  VITE_RAZORPAY_KEY_ID=your-razorpay-key-id
  VITE_RAZORPAY_ENV=production
  ```

- [ ] **Production (Vercel)**:
  - Go to Vercel Dashboard → Project → Settings → Environment Variables
  - Add:
    - `VITE_RAZORPAY_KEY_ID` = `your-razorpay-key-id`
    - `VITE_RAZORPAY_ENV` = `production`
  - Set for: Production, Preview, Development
  - **Redeploy** after adding variables

### 6. Code Changes Completed
- [x] ✅ Razorpay payment integration in checkout
- [x] ✅ Payment status enforcement (orders blocked until payment confirmed)
- [x] ✅ Refund management for super admin
- [x] ✅ Customer cancellation with 1-minute time limit
- [x] ✅ Super admin approval system for customer refunds
- [x] ✅ Payment method and order type badges in POS
- [x] ✅ Dine-in orders don't show payment pending badge

### 7. Testing Checklist
- [ ] **Test Payment Flow**:
  - [ ] Place order with Razorpay
  - [ ] Verify payment modal opens
  - [ ] Complete payment (use test card if available)
  - [ ] Verify order status updates to `paid`
  - [ ] Verify order can be processed in POS

- [ ] **Test Customer Cancellation**:
  - [ ] Cancel order within 1 minute
  - [ ] Verify refund approval status is set to `pending`
  - [ ] Verify super admin sees it in refunds tab

- [ ] **Test Super Admin Refund Approval**:
  - [ ] Approve customer refund request
  - [ ] Process refund
  - [ ] Verify refund is processed successfully

- [ ] **Test Webhook**:
  - [ ] Place a test order
  - [ ] Check Supabase Edge Function logs for webhook events
  - [ ] Verify payment status updates via webhook

---

## ⚠️ Critical Items Before Deployment

1. **Database Script**: Must run `add_customer_cancellation_refund_approval.sql` before deployment
2. **Webhook Secret**: Must configure webhook in Razorpay and get the secret
3. **Edge Functions**: Must be deployed and have all secrets configured
4. **Vercel Environment Variables**: Must be set for production deployment

---

## 🚨 Common Issues to Watch For

1. **"Edge Function returned non-2xx"**: Check Edge Function secrets are set
2. **"Payment modal not opening"**: Check frontend environment variables
3. **"Webhook not working"**: Verify webhook URL and secret match
4. **"Refund approval not working"**: Verify SQL script was run

---

## 📝 Post-Deployment Verification

After deployment, verify:
1. ✅ Payment flow works end-to-end
2. ✅ Webhook receives events (check logs)
3. ✅ Refund approval system works
4. ✅ Customer cancellation works with 1-minute limit
5. ✅ Super admin can approve and process refunds

---

## 🔗 Quick Links

- **Supabase Dashboard**: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde
- **Razorpay Dashboard**: https://dashboard.razorpay.com
- **Vercel Dashboard**: (Your Vercel project)

---

**Status**: ⚠️ **NOT READY** - Database script needs to be run first!


