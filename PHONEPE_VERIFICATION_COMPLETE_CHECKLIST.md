# 💳 PhonePe Integration - Post-Verification Checklist

**Status:** ⏳ **Bank Account Added - Under Verification**  
**Date:** January 2025  
**Next Step:** Wait for PhonePe verification to complete

---

## ✅ **What's Already Done**

### **1. Code Implementation** ✅
- ✅ PhonePe Service (`src/services/phonePeService.ts`) - Complete
- ✅ All 4 Edge Functions created:
  - ✅ `phonepe-webhook` - Webhook handler
  - ✅ `phonepe-initiate-payment` - Payment initiation
  - ✅ `phonepe-check-status` - Status checking
  - ✅ `phonepe-refund` - Refund handling
- ✅ Frontend integration in Checkout page
- ✅ Payment callback page ready
- ✅ Environment variables configured in `env.example`

### **2. Database Schema** ✅
- ✅ `payment_transactions` table ready
- ✅ Payment types defined

---

## 📋 **Step-by-Step Checklist (After Verification)**

### **STEP 1: Get API Credentials** (5-10 minutes)

Once PhonePe verification is **APPROVED**:

1. [ ] **Login to PhonePe Business Dashboard**
   - Go to: https://business.phonepe.com
   - Login with your credentials

2. [ ] **Navigate to API/Settings Section**
   - Look for "API Settings" or "Developer Settings"
   - May be under "Settings" → "API Configuration"

3. [ ] **Collect Required Credentials**
   - [ ] **Merchant ID** (e.g., `MUJFOODCLUB` or similar)
   - [ ] **Salt Key** (Keep this SECRET!)
   - [ ] **Salt Index** (Usually `1`)
   - [ ] **API Key** (Keep this SECRET!)
   - [ ] **Environment** (Sandbox/Production)

4. [ ] **Note Down Webhook Configuration**
   - Webhook URL format: `https://[your-supabase-url].supabase.co/functions/v1/phonepe-webhook`
   - You'll need to configure this in PhonePe dashboard

---

### **STEP 2: Configure Environment Variables** (10 minutes)

#### **2.1: Local Development (.env.local)**

1. [ ] **Create/Update `.env.local` file** (if not exists)
   ```bash
   # PhonePe Configuration
   VITE_PHONEPE_MERCHANT_ID=your-actual-merchant-id
   VITE_PHONEPE_SALT_KEY=your-actual-salt-key
   VITE_PHONEPE_SALT_INDEX=1
   VITE_PHONEPE_API_KEY=your-actual-api-key
   VITE_PHONEPE_ENV=sandbox  # Use 'sandbox' for testing, 'production' for live
   
   # Redirect URL (for local testing)
   VITE_PHONEPE_REDIRECT_URL=http://localhost:5173/payment/callback
   
   # Webhook URL (Supabase Edge Function)
   VITE_PHONEPE_WEBHOOK_URL=https://[your-supabase-url].supabase.co/functions/v1/phonepe-webhook
   ```

2. [ ] **Verify Supabase URL**
   - Check your Supabase project URL
   - Replace `[your-supabase-url]` with actual URL
   - Example: `https://abcdefghijklmnop.supabase.co`

3. [ ] **Restart Development Server**
   ```bash
   npm run dev
   ```

#### **2.2: Supabase Edge Function Secrets** (5 minutes)

1. [ ] **Add Secrets to Supabase**
   ```bash
   # Install Supabase CLI if not installed
   npm install -g supabase
   
   # Login to Supabase
   supabase login
   
   # Link your project
   supabase link --project-ref your-project-ref
   
   # Set secrets for Edge Functions
   supabase secrets set PHONEPE_MERCHANT_ID=your-actual-merchant-id
   supabase secrets set PHONEPE_SALT_KEY=your-actual-salt-key
   supabase secrets set PHONEPE_SALT_INDEX=1
   supabase secrets set PHONEPE_API_KEY=your-actual-api-key
   supabase secrets set PHONEPE_ENV=sandbox
   ```

   **OR** via Supabase Dashboard:
   - Go to: Project Settings → Edge Functions → Secrets
   - Add each secret one by one

2. [ ] **Verify Secrets are Set**
   - Check in Supabase Dashboard
   - All 5 secrets should be present

#### **2.3: Vercel Production Environment** (5 minutes)

1. [ ] **Go to Vercel Dashboard**
   - Navigate to your project
   - Go to: Settings → Environment Variables

2. [ ] **Add PhonePe Variables**
   - Add for **Production**, **Preview**, and **Development**:
     ```
     VITE_PHONEPE_MERCHANT_ID=your-actual-merchant-id
     VITE_PHONEPE_SALT_KEY=your-actual-salt-key
     VITE_PHONEPE_SALT_INDEX=1
     VITE_PHONEPE_API_KEY=your-actual-api-key
     VITE_PHONEPE_ENV=sandbox  # Change to 'production' when ready
     VITE_PHONEPE_REDIRECT_URL=https://mujfoodclub.in/payment/callback
     VITE_PHONEPE_WEBHOOK_URL=https://[your-supabase-url].supabase.co/functions/v1/phonepe-webhook
     ```

3. [ ] **Redeploy Application**
   - After adding variables, trigger a redeploy
   - Or push a commit to trigger auto-deploy

---

### **STEP 3: Configure Webhook in PhonePe Dashboard** (5 minutes)

1. [ ] **Login to PhonePe Business Dashboard**

2. [ ] **Navigate to Webhook Settings**
   - Usually under: Settings → Webhooks or API Settings

3. [ ] **Add Webhook URL**
   ```
   https://[your-supabase-url].supabase.co/functions/v1/phonepe-webhook
   ```
   - Replace `[your-supabase-url]` with your actual Supabase URL

4. [ ] **Configure Webhook Events**
   - ✅ Payment Success
   - ✅ Payment Failure
   - ✅ Refund Success
   - ✅ Refund Failure

5. [ ] **Test Webhook Connectivity**
   - PhonePe may have a "Test Webhook" button
   - Or wait for first payment to test

---

### **STEP 4: Test Integration** (30-60 minutes)

#### **4.1: Test in Sandbox Mode**

1. [ ] **Verify Environment is Set to Sandbox**
   ```bash
   # In .env.local
   VITE_PHONEPE_ENV=sandbox
   ```

2. [ ] **Test Payment Flow Locally**
   - [ ] Start dev server: `npm run dev`
   - [ ] Add items to cart
   - [ ] Go to checkout
   - [ ] Select PhonePe as payment method
   - [ ] Click "Place Order"
   - [ ] Should redirect to PhonePe sandbox payment page
   - [ ] Complete test payment
   - [ ] Should redirect back to callback page
   - [ ] Verify order status updated

3. [ ] **Check Webhook Received**
   - [ ] Check Supabase Edge Function logs
   - [ ] Verify webhook was called
   - [ ] Verify payment status updated in database

4. [ ] **Test Payment Status Check**
   - [ ] If webhook fails, status check should work
   - [ ] Verify fallback mechanism

#### **4.2: Test Edge Functions**

1. [ ] **Test Webhook Function**
   ```bash
   # Test webhook locally (if needed)
   supabase functions serve phonepe-webhook
   ```

2. [ ] **Check Function Logs**
   - Go to Supabase Dashboard → Edge Functions → Logs
   - Verify no errors

#### **4.3: Test Production (After Sandbox Works)**

1. [ ] **Switch to Production Mode**
   ```bash
   # In .env.local and Vercel
   VITE_PHONEPE_ENV=production
   ```

2. [ ] **Update Production URLs**
   - Redirect URL: `https://mujfoodclub.in/payment/callback`
   - Webhook URL: `https://[your-supabase-url].supabase.co/functions/v1/phonepe-webhook`

3. [ ] **Test with Small Amount**
   - Place a test order with minimum amount
   - Complete payment
   - Verify everything works

---

### **STEP 5: Verify Database Integration** (5 minutes)

1. [ ] **Check Payment Transaction Created**
   ```sql
   -- Run in Supabase SQL Editor
   SELECT * FROM payment_transactions 
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

2. [ ] **Verify Order Payment Status**
   ```sql
   -- Check order payment status
   SELECT id, order_number, payment_status, total_amount 
   FROM orders 
   WHERE payment_method = 'phonepe'
   ORDER BY created_at DESC 
   LIMIT 5;
   ```

3. [ ] **Check for Errors**
   - Review any failed transactions
   - Check error logs

---

### **STEP 6: Security Verification** (10 minutes)

1. [ ] **Verify Secrets are NOT in Code**
   - [ ] Check `.env.local` is in `.gitignore`
   - [ ] Verify no credentials in Git history
   - [ ] Check `env.example` has placeholders only

2. [ ] **Verify Webhook Signature Validation**
   - [ ] Check `phonepe-webhook` function verifies signatures
   - [ ] Test with invalid signature (should reject)

3. [ ] **Verify HTTPS Only**
   - [ ] All URLs use HTTPS
   - [ ] No HTTP endpoints exposed

---

### **STEP 7: Documentation & Monitoring** (10 minutes)

1. [ ] **Update Documentation**
   - [ ] Mark PhonePe integration as complete
   - [ ] Document any issues encountered
   - [ ] Note any PhonePe-specific configurations

2. [ ] **Set Up Monitoring**
   - [ ] Monitor payment success rate
   - [ ] Set up alerts for payment failures
   - [ ] Monitor webhook delivery

3. [ ] **Test Error Scenarios**
   - [ ] Test payment cancellation
   - [ ] Test payment failure
   - [ ] Test refund flow (if needed)

---

## 🚨 **Important Notes**

### **Security Reminders:**
- ⚠️ **NEVER** commit API keys or secrets to Git
- ⚠️ **NEVER** share credentials in screenshots or messages
- ⚠️ Use different credentials for sandbox and production
- ⚠️ Rotate keys if compromised

### **Testing Reminders:**
- ✅ Always test in sandbox first
- ✅ Test with minimum amounts initially
- ✅ Verify webhook is working before going live
- ✅ Test all payment scenarios (success, failure, cancellation)

### **Common Issues:**
- **Webhook not received:** Check URL is correct and accessible
- **Payment fails:** Verify merchant ID and API key are correct
- **Redirect not working:** Check redirect URL matches PhonePe dashboard
- **Signature verification fails:** Check salt key is correct

---

## 📊 **Verification Status**

- [ ] **Step 1:** API Credentials Obtained
- [ ] **Step 2:** Environment Variables Configured
- [ ] **Step 3:** Webhook Configured in PhonePe
- [ ] **Step 4:** Sandbox Testing Complete
- [ ] **Step 5:** Database Integration Verified
- [ ] **Step 6:** Security Verified
- [ ] **Step 7:** Documentation Updated

---

## 🎯 **Next Steps After Verification**

1. **Wait for PhonePe Approval** ⏳
   - Usually takes 2-5 business days
   - Check email for approval notification

2. **Once Approved:**
   - Follow this checklist step by step
   - Start with Step 1 (Get API Credentials)
   - Test thoroughly in sandbox before production

3. **Go Live:**
   - After successful sandbox testing
   - Switch to production mode
   - Monitor closely for first few days

---

## 📞 **Support Resources**

- **PhonePe Business Support:** Available in dashboard
- **PhonePe API Docs:** https://developer.phonepe.com/
- **Supabase Edge Functions Docs:** https://supabase.com/docs/guides/functions

---

**Current Status:** ⏳ **Waiting for PhonePe Verification Approval**

**Estimated Time After Approval:** 1-2 hours for complete setup and testing

**Last Updated:** January 2025

