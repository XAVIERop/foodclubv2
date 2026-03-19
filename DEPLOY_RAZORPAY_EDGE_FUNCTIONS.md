# Deploy Razorpay Edge Functions

## Problem
The error "Failed to send a request to the Edge Function" means the Razorpay Edge Functions are not deployed to Supabase yet.

## Solution
Deploy all 5 Razorpay Edge Functions to Supabase.

---

## Step 1: Install Supabase CLI (if not installed)

```bash
npm install -g supabase
```

---

## Step 2: Login to Supabase

```bash
supabase login
```

This will open a browser window for authentication.

---

## Step 3: Link Your Project

```bash
cd /Users/pv/MUJFOODCLUB
supabase link --project-ref kblazvxfducwviyyiwde
```

(Your project ref is in your Supabase URL: `https://kblazvxfducwviyyiwde.supabase.co`)

---

## Step 4: Deploy All Razorpay Edge Functions

Deploy each function one by one:

```bash
# 1. Create Razorpay Order
supabase functions deploy razorpay-create-order

# 2. Verify Payment
supabase functions deploy razorpay-verify-payment

# 3. Webhook Handler
supabase functions deploy razorpay-webhook

# 4. Check Payment Status
supabase functions deploy razorpay-check-status

# 5. Refund Handler
supabase functions deploy razorpay-refund
```

**Or deploy all at once:**
```bash
supabase functions deploy razorpay-create-order razorpay-verify-payment razorpay-webhook razorpay-check-status razorpay-refund
```

---

## Step 5: Verify Deployment

1. Go to Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Go to **Edge Functions**
4. You should see all 5 Razorpay functions listed:
   - ✅ `razorpay-create-order`
   - ✅ `razorpay-verify-payment`
   - ✅ `razorpay-webhook`
   - ✅ `razorpay-check-status`
   - ✅ `razorpay-refund`

---

## Step 6: Verify Environment Variables

Make sure these secrets are set in Supabase:

1. Go to **Settings** → **Edge Functions** → **Secrets**
2. Verify these exist:
   - ✅ `RAZORPAY_KEY_ID` = `[ROTATED_RAZORPAY_KEY_ID]`
   - ✅ `RAZORPAY_KEY_SECRET` = `[ROTATED_RAZORPAY_KEY_SECRET]`
   - ✅ `RAZORPAY_ENV` = `production`
   - ✅ `RAZORPAY_WEBHOOK_SECRET` = (your webhook secret from Razorpay)

---

## Step 7: Test

1. Restart your dev server:
   ```bash
   npm run dev
   ```

2. Try placing an order with Razorpay payment
3. The payment modal should open without errors

---

## Troubleshooting

### Error: "Function not found"
- Make sure you deployed all functions
- Check Supabase Dashboard → Edge Functions to verify

### Error: "Authentication failed"
- Run `supabase login` again
- Make sure you're linked to the correct project

### Error: "Missing environment variables"
- Go to Supabase Dashboard → Settings → Edge Functions → Secrets
- Add all required secrets (see Step 6)

### Error: "Network error"
- Check your internet connection
- Verify Supabase URL is correct in `.env.local`

---

## Quick Deploy Script

You can also create a script to deploy all at once:

```bash
#!/bin/bash
# deploy-razorpay-functions.sh

echo "🚀 Deploying Razorpay Edge Functions..."

supabase functions deploy razorpay-create-order
supabase functions deploy razorpay-verify-payment
supabase functions deploy razorpay-webhook
supabase functions deploy razorpay-check-status
supabase functions deploy razorpay-refund

echo "✅ All Razorpay functions deployed!"
```

Save as `deploy-razorpay-functions.sh`, make it executable:
```bash
chmod +x deploy-razorpay-functions.sh
./deploy-razorpay-functions.sh
```


