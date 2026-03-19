# Razorpay Troubleshooting Guide

## ⚠️ Error: "Edge Function returned a non-2xx status code"

This error means the Edge Function is being called but returning an error status (400, 401, 500, etc.).

---

## 🔍 Step 1: Check Edge Function Logs

**Go to:** https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/functions/razorpay-create-order/logs

**Look for:**
- ❌ "Missing required configuration" → Environment variables not set
- ❌ "Authentication failed" (401/403) → Wrong API credentials
- ❌ "Invalid amount" → Amount format issue
- ❌ "Non-JSON response" → API endpoint or credentials issue

---

## ✅ Step 2: Verify Environment Variables

**Go to:** https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/settings/functions

**Click "Secrets" tab and verify:**

1. **`RAZORPAY_KEY_ID`**
   - Value: `[ROTATED_RAZORPAY_KEY_ID]`
   - Status: ✅ Must be set

2. **`RAZORPAY_KEY_SECRET`**
   - Value: `[ROTATED_RAZORPAY_KEY_SECRET]`
   - Status: ✅ Must be set

3. **`RAZORPAY_ENV`**
   - Value: `production`
   - Status: ✅ Must be set

4. **`RAZORPAY_WEBHOOK_SECRET`**
   - Value: (your webhook secret)
   - Status: ⚠️ Optional for order creation, but needed for webhooks

**If any are missing:**
1. Click "Add new secret"
2. Enter Name and Value
3. Click "Save"
4. Wait 10-20 seconds for propagation

---

## 🔍 Step 3: Check Razorpay Dashboard

1. **Go to:** https://dashboard.razorpay.com
2. **Login** with your Razorpay account
3. **Check API Keys:**
   - Go to Settings → API Keys
   - Verify the Key ID matches: `[ROTATED_RAZORPAY_KEY_ID]`
   - Verify you're in **Live Mode** (not Test Mode)

4. **Check Account Status:**
   - Ensure your account is active
   - Check if there are any restrictions

---

## 🔍 Step 4: Test API Credentials Directly

You can test if the credentials work by running this in Supabase SQL Editor:

```sql
-- This will call the Edge Function and show the error
SELECT net.http_post(
  url := 'https://kblazvxfducwviyyiwde.supabase.co/functions/v1/razorpay-create-order',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer YOUR_ANON_KEY'
  ),
  body := jsonb_build_object(
    'orderId', 'test-order-123',
    'amount', 10000,
    'customerName', 'Test User',
    'customerPhone', '+919876543210'
  )
);
```

**Or use curl:**
```bash
curl -X POST https://kblazvxfducwviyyiwde.supabase.co/functions/v1/razorpay-create-order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -d '{
    "orderId": "test-order-123",
    "amount": 10000,
    "customerName": "Test User",
    "customerPhone": "+919876543210"
  }'
```

---

## 🐛 Common Issues & Fixes

### Issue 1: "Missing required configuration"
**Fix:** Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to Supabase Edge Functions secrets

### Issue 2: "Authentication failed" (401/403)
**Possible causes:**
- Wrong Key ID or Key Secret
- Using Test Mode keys in Live Mode (or vice versa)
- Keys have been regenerated in Razorpay dashboard

**Fix:**
1. Go to Razorpay Dashboard → Settings → API Keys
2. Verify you're using the correct keys for your mode (Live/Test)
3. If keys were regenerated, update them in Supabase

### Issue 3: "Invalid amount"
**Fix:** Amount must be an integer in paise (e.g., 10000 = ₹100.00)

### Issue 4: "Non-JSON response"
**Possible causes:**
- Wrong API endpoint
- Network issue
- Razorpay API is down

**Fix:**
- Check Razorpay status page
- Verify API endpoint is correct: `https://api.razorpay.com/v1/orders`

---

## 📋 Quick Checklist

- [ ] Edge Function logs checked
- [ ] All 4 secrets added to Supabase
- [ ] Keys verified in Razorpay dashboard
- [ ] Account is in Live Mode (if using live keys)
- [ ] Account is active (no restrictions)
- [ ] Tested with curl or SQL query
- [ ] Waited 10-20 seconds after adding secrets

---

## 🔄 Redeploy Edge Function (If Needed)

If you updated secrets, you may need to redeploy:

```bash
cd /Users/pv/MUJFOODCLUB
supabase functions deploy razorpay-create-order
```

---

**Most likely issue:** Missing or incorrect environment variables in Supabase Edge Functions secrets.

**Next step:** Check the Edge Function logs to see the exact error message!


