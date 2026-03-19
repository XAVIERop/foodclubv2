# 🔐 Vercel Environment Variables Configuration

## Required Environment Variables (Must Have)

### Supabase Configuration
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### Razorpay Payment Gateway
```bash
VITE_RAZORPAY_KEY_ID=your-razorpay-key-id
VITE_RAZORPAY_ENV=production
```

### Application Configuration
```bash
VITE_APP_ENV=production
VITE_APP_NAME=Food Club
VITE_APP_URL=https://mujfoodclub.in
```

---

## Optional but Recommended Environment Variables

### ImageKit (for image hosting/CDN)
```bash
VITE_USE_IMAGEKIT=true
VITE_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/foodclub
VITE_IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
```

### PhonePe Payment Gateway (if using)
```bash
VITE_PHONEPE_MERCHANT_ID=your-merchant-id
VITE_PHONEPE_SALT_KEY=your-salt-key
VITE_PHONEPE_SALT_INDEX=1
VITE_PHONEPE_API_KEY=your-api-key
VITE_PHONEPE_ENV=production
VITE_PHONEPE_REDIRECT_URL=https://mujfoodclub.in/payment/callback
VITE_PHONEPE_WEBHOOK_URL=https://your-supabase-url.supabase.co/functions/v1/phonepe-webhook
```

### Monitoring & Analytics
```bash
VITE_SENTRY_DSN=https://dd70919f5cfeefa79d07f0b48954b318@o4510614109093888.ingest.us.sentry.io/4510614115254272
VITE_VERCEL_ANALYTICS_ID=your-vercel-analytics-id
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_ERROR_TRACKING=true
VITE_ENABLE_PERFORMANCE_MONITORING=true
```

### Email Service (Brevo)
```bash
VITE_BREVO_API_KEY=your-brevo-api-key
VITE_BREVO_SENDER_EMAIL=support@mujfoodclub.in
VITE_BREVO_SENDER_NAME=Food Club
VITE_BREVO_REPLY_TO=support@mujfoodclub.in
```

### Security Configuration
```bash
VITE_CORS_ORIGIN=https://mujfoodclub.in
VITE_RATE_LIMIT_ENABLED=true
VITE_RATE_LIMIT_REQUESTS_PER_MINUTE=60
```

### Company Details (for invoices)
```bash
VITE_COMPANY_GSTIN=your-gstin-here
VITE_COMPANY_FSSAI=your-fssai-license-number
VITE_COMPANY_ADDRESS=your-registered-company-address
```

---

## ⚠️ Important Notes

1. **Razorpay Secret Key**: The `VITE_RAZORPAY_KEY_SECRET` should **NEVER** be added to Vercel environment variables. It must only be added to Supabase Edge Functions environment variables.

2. **Supabase Edge Functions**: Make sure to add the Razorpay secret key to your Supabase project's Edge Functions environment variables:
   - Go to Supabase Dashboard → Edge Functions → Settings
   - Add: `RAZORPAY_KEY_SECRET=your-secret-key-here`

3. **PhonePe Secret**: Similarly, PhonePe secrets should be in Supabase Edge Functions, not Vercel.

4. **PrintNode API Keys**: These are optional and only needed if you're using thermal printing. You can add them if needed:
   ```bash
   VITE_PRINTNODE_API_KEY=your-main-key
   VITE_CHATKARA_PRINTNODE_API_KEY=your-chatkara-key
   # ... etc for other cafes
   ```

---

## 🚀 Quick Setup Steps for Vercel

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add all the **Required** variables above
4. Add any **Optional** variables you're using
5. Make sure to set them for **Production**, **Preview**, and **Development** environments
6. Redeploy your application

---

## ✅ Verification Checklist

After adding environment variables, verify:
- [ ] Supabase connection works (check browser console)
- [ ] Razorpay payment modal opens correctly
- [ ] Images load from ImageKit (if using)
- [ ] No console errors about missing environment variables

