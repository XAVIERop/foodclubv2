# Razorpay Payment Gateway Setup Guide

## ✅ Your Credentials

- **Live Key ID**: `[ROTATED_RAZORPAY_KEY_ID]`
- **Live Key Secret**: `[ROTATED_RAZORPAY_KEY_SECRET]` ⚠️ **KEEP SECRET - NEVER EXPOSE TO FRONTEND**

---

## 📋 Setup Steps

### 1. Frontend Environment Variables (.env.local)

Add these to your `.env.local` file (or `.env` file):

```bash
# Razorpay Configuration (Frontend - Public Key Only)
VITE_RAZORPAY_KEY_ID=your-razorpay-key-id
VITE_RAZORPAY_ENV=production
```

**⚠️ Important**: The Key Secret should NEVER be added to the frontend `.env` file. It's only used in Supabase Edge Functions.

---

### 2. Supabase Edge Functions Environment Variables

You need to add these to your Supabase project's Edge Functions environment:

#### Steps:
1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Go to **Settings** → **Edge Functions** → **Secrets**
4. Add the following environment variables:

```bash
# Razorpay Configuration (Backend - Full Credentials)
RAZORPAY_KEY_ID=[ROTATED_RAZORPAY_KEY_ID]
RAZORPAY_KEY_SECRET=[ROTATED_RAZORPAY_KEY_SECRET]
RAZORPAY_ENV=production
RAZORPAY_WEBHOOK_SECRET=your-webhook-secret-here
```

**Note**: You'll need to get the `RAZORPAY_WEBHOOK_SECRET` from your Razorpay dashboard after setting up the webhook.

---

### 3. Configure Razorpay Webhook

1. Go to Razorpay Dashboard: https://dashboard.razorpay.com
2. Navigate to **Settings** → **Webhooks**
3. Click **Add New Webhook**
4. Set the webhook URL to:
   ```
   https://your-project-id.supabase.co/functions/v1/razorpay-webhook
   ```
   Replace `your-project-id` with your actual Supabase project ID.
5. Select the following events:
   - `payment.authorized`
   - `payment.captured`
   - `payment.failed`
   - `refund.created`
   - `refund.processed`
6. Copy the **Webhook Secret** and add it to Supabase Edge Functions as `RAZORPAY_WEBHOOK_SECRET`

---

### 4. Vercel Environment Variables (for Production)

If you're deploying to Vercel, also add the frontend variables there:

1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add:
   ```
   VITE_RAZORPAY_KEY_ID=your-razorpay-key-id
   VITE_RAZORPAY_ENV=production
   ```
3. Make sure to set them for **Production**, **Preview**, and **Development** environments
4. Redeploy your application

---

### 5. Test the Integration

1. Restart your development server:
   ```bash
   npm run dev
   ```

2. Go to checkout page and select "Razorpay" as payment method
3. Place a test order (use Razorpay test cards if in sandbox mode)
4. Verify payment flow works correctly

---

## 🔒 Security Notes

- ✅ **Key ID** is public and safe to use in frontend
- ❌ **Key Secret** must ONLY be in Supabase Edge Functions, never in frontend code
- ❌ Never commit secrets to git
- ✅ Always use environment variables for sensitive data

---

## 📝 Edge Functions That Need These Credentials

The following Edge Functions use Razorpay credentials:

1. `razorpay-create-order` - Creates Razorpay orders
2. `razorpay-verify-payment` - Verifies payment signatures
3. `razorpay-webhook` - Handles webhook events
4. `razorpay-check-status` - Checks payment status
5. `razorpay-refund` - Processes refunds

All of these functions read from the Supabase Edge Functions environment variables.

---

## 🐛 Troubleshooting

### Payment modal not opening?
- Check browser console for errors
- Verify `VITE_RAZORPAY_KEY_ID` is set correctly
- Make sure Razorpay checkout script loads (check Network tab)

### Payment verification fails?
- Verify `RAZORPAY_KEY_SECRET` is set in Supabase Edge Functions
- Check Edge Function logs in Supabase dashboard

### Webhook not working?
- Verify webhook URL is correct in Razorpay dashboard
- Check `RAZORPAY_WEBHOOK_SECRET` matches the one in Razorpay dashboard
- Check Edge Function logs for webhook errors

---

## ✅ Checklist

- [ ] Added `VITE_RAZORPAY_KEY_ID` to frontend `.env.local`
- [ ] Added `VITE_RAZORPAY_ENV=production` to frontend `.env.local`
- [ ] Added all Razorpay credentials to Supabase Edge Functions secrets
- [ ] Configured webhook in Razorpay dashboard
- [ ] Added webhook secret to Supabase Edge Functions
- [ ] Added frontend variables to Vercel (if deploying)
- [ ] Tested payment flow
- [ ] Verified webhook receives events

---

**Need help?** Check the Edge Function logs in Supabase dashboard for detailed error messages.


