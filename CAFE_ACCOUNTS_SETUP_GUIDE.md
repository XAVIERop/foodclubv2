# 🏪 Cafe Razorpay Accounts Setup Guide

## Overview

To enable split payments for all orders going forward, you need to set up Razorpay fund accounts for **all active cafes**. This guide walks you through the process.

## Step 1: Check Current Status

Run this query to see which cafes need accounts:

```sql
-- Run in Supabase SQL Editor
scripts/setup_all_cafes_razorpay_accounts.sql
```

This shows:
- ✅ Cafes ready for split payments
- ⚠️ Cafes with accounts pending verification
- ❌ Cafes needing setup

## Step 2: Set Up Razorpay Accounts

For each cafe, you have two options:

### Option A: Use Edge Function (Recommended)

If you have the `razorpay-create-contact` Edge Function:

```typescript
// For each cafe, call this function
const response = await supabase.functions.invoke('razorpay-create-contact', {
  body: {
    cafeId: 'cafe-uuid',
    accountHolderName: 'Cafe Owner Name',
    accountNumber: '1234567890',
    ifscCode: 'HDFC0001234'
  }
});

// Then update the cafe with the fund account ID
await supabase
  .from('cafes')
  .update({
    razorpay_fund_account_id: response.data.fund_account_id,
    razorpay_account_verified: true
  })
  .eq('id', 'cafe-uuid');
```

### Option B: Manual Setup via Razorpay Dashboard

1. **Log in to Razorpay Dashboard**
2. Go to **Contacts** → **Create Contact**
   - Name: Cafe Owner Name
   - Email: cafe-{cafe-id}@mujfoodclub.in
   - Phone: Cafe phone number
   - Type: Vendor
   - Reference ID: Cafe ID
3. Go to **Fund Accounts** → **Create Fund Account**
   - Select the contact you just created
   - Account Type: Bank Account
   - Enter bank details (Account Number, IFSC, Account Holder Name)
4. **Copy the Fund Account ID** (starts with `fa_`)
5. **Update the database**:

```sql
-- Use this script
scripts/update_cafe_razorpay_account.sql

-- Or manually:
UPDATE public.cafes 
SET 
    razorpay_fund_account_id = 'fa_xxxxxxxxxxxxx',  -- From Razorpay
    razorpay_account_verified = true
WHERE id = 'cafe-uuid-here';
```

## Step 3: Verify Setup

After setting up accounts, verify:

```sql
-- Check all cafes status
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
WHERE is_active = true
ORDER BY status, name;
```

## Step 4: Test Split Payments

1. Place a test order with a cafe that has Razorpay account
2. Complete payment
3. Check if split was applied:

```sql
SELECT 
    order_number,
    total_amount,
    commission_amount,
    delivery_charge,
    cafe_payment_amount,
    platform_payment_amount,
    payment_split_applied
FROM public.orders
WHERE payment_status = 'paid'
ORDER BY created_at DESC
LIMIT 5;
```

## Important Notes

### ⚠️ Split Payment Behavior

- **Cafes WITH Razorpay account**: Payment automatically splits
  - Cafe gets: Order Amount - Commission - Delivery
  - Platform gets: Commission + Delivery

- **Cafes WITHOUT Razorpay account**: Payment goes to platform account
  - You can manually payout later using existing payout system
  - Split payment will be skipped (non-blocking error)

### 🔄 Automatic Split for All Orders

Once a cafe has a verified Razorpay account:
- ✅ **All future orders** will automatically split
- ✅ No manual intervention needed
- ✅ Split happens automatically after payment is captured

### 📋 Priority Order

Set up cafes in this priority:
1. **High-volume cafes** (most orders)
2. **Active cafes** (recent orders)
3. **All other cafes**

Use Query 2 in `setup_all_cafes_razorpay_accounts.sql` to see priority list.

## Bulk Setup Script

If you have bank account details in `cafe_bank_accounts` table:

```sql
-- This will sync fund account IDs from cafe_bank_accounts to cafes table
-- (if you've already created Razorpay accounts)
UPDATE public.cafes c
SET 
    razorpay_fund_account_id = cba.razorpay_fund_account_id,
    razorpay_account_verified = cba.is_verified,
    updated_at = NOW()
FROM public.cafe_bank_accounts cba
WHERE c.id = cba.cafe_id
    AND cba.is_active = true
    AND cba.razorpay_fund_account_id IS NOT NULL;
```

## Troubleshooting

### ❌ "Fund account not found"
→ Verify `razorpay_fund_account_id` is correct in `cafes` table

### ⚠️ "Split payment skipped"
→ Cafe doesn't have verified Razorpay account. Payment goes to platform (normal fallback).

### ❌ "Transfer failed"
→ Check Razorpay Dashboard → Transfers for error details

## Next Steps

1. ✅ Run `setup_all_cafes_razorpay_accounts.sql` to see status
2. ✅ Set up Razorpay accounts for all cafes
3. ✅ Verify all cafes are ready
4. ✅ Test with a few orders
5. ✅ Monitor split payments with `verify_payment_split.sql`

## Support

- **Razorpay Support**: support@razorpay.com
- **Route API Docs**: https://razorpay.com/docs/route/

