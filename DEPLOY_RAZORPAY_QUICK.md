# Quick Deploy Razorpay Edge Functions

## ⚠️ The Error You're Seeing
"Failed to send a request to the Edge Function" means the Razorpay Edge Functions are not deployed yet.

## ✅ Solution: Deploy the Functions

### Option 1: Using Supabase CLI (Recommended)

**Step 1: Login to Supabase**
Open a terminal and run:
```bash
cd /Users/pv/MUJFOODCLUB
supabase login
```
This will open a browser window for you to authenticate.

**Step 2: Link Your Project**
```bash
supabase link --project-ref kblazvxfducwviyyiwde
```

**Step 3: Deploy All Functions**
```bash
# Deploy all 5 Razorpay functions
supabase functions deploy razorpay-create-order
supabase functions deploy razorpay-verify-payment
supabase functions deploy razorpay-webhook
supabase functions deploy razorpay-check-status
supabase functions deploy razorpay-refund
```

---

### Option 2: Using Supabase Dashboard (Alternative)

If CLI doesn't work, you can deploy via the Supabase Dashboard:

1. Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/functions
2. Click "Create a new function" or "Deploy from local"
3. For each function:
   - Upload the folder: `supabase/functions/razorpay-create-order`
   - Upload the folder: `supabase/functions/razorpay-verify-payment`
   - Upload the folder: `supabase/functions/razorpay-webhook`
   - Upload the folder: `supabase/functions/razorpay-check-status`
   - Upload the folder: `supabase/functions/razorpay-refund`

---

## ✅ Verify Deployment

After deployment, check:
1. Go to Supabase Dashboard → Edge Functions
2. You should see all 5 functions listed
3. Try placing an order again - the error should be gone

---

## 🔧 If Still Getting Errors

1. **Check Environment Variables:**
   - Go to Supabase Dashboard → Settings → Edge Functions → Secrets
   - Verify all Razorpay secrets are set (see RAZORPAY_SETUP.md)

2. **Check Function Logs:**
   - Go to Supabase Dashboard → Edge Functions → Logs
   - Look for errors in `razorpay-create-order` function

3. **Test Function Directly:**
   - Go to Supabase Dashboard → Edge Functions
   - Click on `razorpay-create-order`
   - Click "Invoke" to test it

---

## 📝 Summary

The Edge Functions are created but need to be deployed. Once deployed, the payment flow will work correctly:
- Order created with `payment_status = 'pending'`
- Payment modal opens
- Payment verified
- `payment_status` updated to `'paid'`
- Order can be processed


