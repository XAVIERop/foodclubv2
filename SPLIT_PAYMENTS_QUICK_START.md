# 🚀 Split Payments Quick Start

## Why Split Payments?

**Current Problem**: All payments settle in your bank account, then you manually payout to cafes.

**Solution**: Use Razorpay Route to split payments at payment time:
- **Cafe gets**: Order amount - Commission - Delivery charge
- **Platform gets**: Commission + Delivery charge

## Quick Setup (5 Steps)

### ✅ Step 1: Enable Razorpay Route API

1. Log in to Razorpay Dashboard
2. Go to **Settings → API Keys**
3. Enable **Route API** (contact Razorpay support if not visible)
4. ⚠️ **Important**: Route API only works in **live mode**, not test mode

### ✅ Step 2: Run Database Setup

```sql
-- Run in Supabase SQL Editor
scripts/setup_razorpay_split_payments.sql
```

This adds:
- `razorpay_fund_account_id` to `cafes` table
- `razorpay_account_verified` to `cafes` table
- Split payment tracking columns to `orders` table

### ✅ Step 3: Create Razorpay Fund Accounts for Cafes

For each cafe, create a Razorpay fund account:

**Option A: Use Edge Function** (if you have `razorpay-create-contact`)
```typescript
await supabase.functions.invoke('razorpay-create-contact', {
  body: {
    cafeId: 'cafe-uuid',
    accountHolderName: 'Owner Name',
    accountNumber: '1234567890',
    ifscCode: 'HDFC0001234'
  }
});
```

**Option B: Manual Setup**
1. Razorpay Dashboard → **Contacts** → Create contact
2. **Fund Accounts** → Create bank account
3. Copy `fund_account_id`
4. Update database:
```sql
UPDATE public.cafes 
SET 
  razorpay_fund_account_id = 'fa_xxxxxxxxxxxxx',
  razorpay_account_verified = true
WHERE id = 'cafe-uuid';
```

### ✅ Step 4: Deploy Edge Functions

Deploy the split payment function:

```bash
# Deploy split payment function
supabase functions deploy razorpay-split-payment

# Update webhook (already updated in code)
supabase functions deploy razorpay-webhook
```

### ✅ Step 5: Test

1. Place a test order with Razorpay payment
2. Check if payment is split:
```sql
SELECT 
  order_number,
  total_amount,
  cafe_payment_amount,
  platform_payment_amount,
  payment_split_applied,
  razorpay_transfer_id
FROM public.orders
WHERE payment_split_applied = true
ORDER BY created_at DESC
LIMIT 5;
```

## How It Works

1. **Customer pays** → Payment goes to your Razorpay account
2. **Payment captured** → Webhook triggers
3. **Split payment** → Transfer created to cafe account
4. **Cafe receives** → Order Amount - Commission - Delivery Charge (directly in their account)
5. **Your bank keeps** → Commission + Delivery Charge (stays in your account)

### Example Split:
- Order: ₹500
- Commission: ₹50 (10%)
- Delivery: ₹25
- **Cafe gets**: ₹425 (₹500 - ₹50 - ₹25)
- **You get**: ₹75 (₹50 + ₹25)

## Verification Queries

### Check which cafes are ready:
```sql
SELECT 
  name,
  razorpay_fund_account_id,
  razorpay_account_verified,
  CASE 
    WHEN razorpay_fund_account_id IS NOT NULL AND razorpay_account_verified = true 
    THEN '✅ Ready'
    ELSE '❌ Not Ready'
  END as status
FROM public.cafes
WHERE is_active = true;
```

### Check split payments:
```sql
-- See scripts/verify_payment_split.sql for detailed queries
SELECT 
  o.order_number,
  o.total_amount,
  o.commission_amount,
  o.delivery_charge,
  o.cafe_payment_amount as cafe_gets,
  o.platform_payment_amount as you_get,
  o.payment_split_applied,
  c.name as cafe_name
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.payment_status = 'paid'
ORDER BY o.created_at DESC
LIMIT 20;
```

## Troubleshooting

### ❌ "Route API not enabled"
→ Contact Razorpay support to enable Route API

### ❌ "Fund account not found"
→ Verify `razorpay_fund_account_id` is correct in `cafes` table

### ❌ "Transfer failed"
→ Check Razorpay Dashboard → Transfers for error details

### ⚠️ Split payment skipped
→ Cafe doesn't have verified Razorpay account. Payment goes to platform (normal behavior).

## Important Notes

1. **Route API requires approval** from Razorpay
2. **Only works in live mode** (not test/sandbox)
3. **Fund accounts must be verified** before transfers
4. **Fallback**: If cafe doesn't have account, payment goes to platform (you can payout manually)

## Support

- **Razorpay Support**: support@razorpay.com
- **Route API Docs**: https://razorpay.com/docs/route/
- **Full Setup Guide**: See `RAZORPAY_SPLIT_PAYMENTS_SETUP.md`

