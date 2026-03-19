# Razorpay Deployment - Step by Step

## 🎯 Current Status
- ✅ Razorpay service code created
- ✅ Edge Functions code created
- ✅ Frontend integration complete
- ✅ Payment flow protection implemented
- ⚠️ **Edge Functions NOT deployed yet** (causing the error)
- ⚠️ **SQL function NOT updated yet** (needs to be run)

---

## Step 1: Update Database Function (REQUIRED)

**Run this SQL script in Supabase SQL Editor:**

1. Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/sql
2. Open the file: `scripts/update_order_function_payment_status.sql`
3. Copy the entire SQL script
4. Paste it in the SQL Editor
5. Click "Run"

This updates the order creation function to set `payment_status = 'pending'` for Razorpay/PhonePe orders.

---

## Step 2: Deploy Edge Functions (REQUIRED)

### Method A: Using Supabase CLI

**Open a terminal and run:**

```bash
cd /Users/pv/MUJFOODCLUB

# 1. Login (will open browser)
supabase login

# 2. Link project
supabase link --project-ref kblazvxfducwviyyiwde

# 3. Deploy all functions
supabase functions deploy razorpay-create-order
supabase functions deploy razorpay-verify-payment
supabase functions deploy razorpay-webhook
supabase functions deploy razorpay-check-status
supabase functions deploy razorpay-refund
```

### Method B: Using Supabase Dashboard

1. Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/functions
2. For each function, click "Deploy function" and upload the folder:
   - `supabase/functions/razorpay-create-order`
   - `supabase/functions/razorpay-verify-payment`
   - `supabase/functions/razorpay-webhook`
   - `supabase/functions/razorpay-check-status`
   - `supabase/functions/razorpay-refund`

---

## Step 3: Verify Environment Variables

Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/settings/functions

Verify these secrets exist:
- ✅ `RAZORPAY_KEY_ID` = `[ROTATED_RAZORPAY_KEY_ID]`
- ✅ `RAZORPAY_KEY_SECRET` = `[ROTATED_RAZORPAY_KEY_SECRET]`
- ✅ `RAZORPAY_ENV` = `production`
- ✅ `RAZORPAY_WEBHOOK_SECRET` = (your webhook secret)

---

## Step 4: Test

1. Restart dev server:
   ```bash
   npm run dev
   ```

2. Place a test order with Razorpay
3. Payment modal should open without errors
4. Complete payment
5. Verify order can be processed in POS dashboard

---

## ✅ Checklist

- [ ] SQL script executed (`update_order_function_payment_status.sql`)
- [ ] All 5 Edge Functions deployed
- [ ] Environment variables set in Supabase
- [ ] Test order placed successfully
- [ ] Payment modal opens
- [ ] Payment completes
- [ ] Order can be processed after payment

---

## 🐛 Troubleshooting

### "Failed to send a request to the Edge Function"
- **Fix**: Deploy the Edge Functions (Step 2)

### "Payment Pending" error in POS
- **This is CORRECT behavior** - order is blocked until payment is confirmed
- Complete the payment first, then try processing

### "Function not found"
- **Fix**: Make sure all functions are deployed
- Check Supabase Dashboard → Edge Functions

### "Missing environment variables"
- **Fix**: Add secrets in Supabase Dashboard → Settings → Edge Functions → Secrets


