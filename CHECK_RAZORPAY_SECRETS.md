# Check Razorpay Secrets - Quick Guide

## ⚠️ Error: "Edge Function returned a non-2xx status code"

This usually means the Edge Function is missing required environment variables.

---

## ✅ Step 1: Check Edge Function Logs

1. Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/functions
2. Click on `razorpay-create-order`
3. Click on **"Logs"** tab
4. Look for the most recent error
5. The error will tell you exactly what's missing

---

## ✅ Step 2: Verify Secrets Are Set

Go to: https://supabase.com/dashboard/project/kblazvxfducwviyyiwde/settings/functions

Click on **"Secrets"** tab and verify these 4 secrets exist:

### Required Secrets:

1. **`RAZORPAY_KEY_ID`**
   - Value: `[ROTATED_RAZORPAY_KEY_ID]`
   - Status: ⚠️ **MUST BE SET**

2. **`RAZORPAY_KEY_SECRET`**
   - Value: `[ROTATED_RAZORPAY_KEY_SECRET]`
   - Status: ⚠️ **MUST BE SET**

3. **`RAZORPAY_ENV`**
   - Value: `production`
   - Status: ⚠️ **MUST BE SET**

4. **`RAZORPAY_WEBHOOK_SECRET`**
   - Value: (your webhook secret from Razorpay)
   - Status: ⚠️ **MUST BE SET**

---

## ✅ Step 3: Add Missing Secrets

If any are missing:

1. Click **"Add new secret"**
2. Enter the **Name** (e.g., `RAZORPAY_KEY_ID`)
3. Enter the **Value** (e.g., `your-razorpay-key-id`)
4. Click **"Save"**
5. Repeat for all 4 secrets

---

## ✅ Step 4: Test Again

After adding secrets:

1. Wait 10-20 seconds for secrets to propagate
2. Try placing an order with Razorpay again
3. Check the logs if it still fails

---

## 🔍 Common Error Messages

### "Missing required environment variables"
- **Fix**: Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`

### "Razorpay not configured"
- **Fix**: Add all 4 secrets listed above

### "Authentication failed"
- **Fix**: Check `RAZORPAY_KEY_SECRET` is correct

---

## 📝 Quick Checklist

- [ ] All 4 secrets added to Supabase
- [ ] Waited 10-20 seconds after adding secrets
- [ ] Checked Edge Function logs for specific error
- [ ] Tested payment flow again


