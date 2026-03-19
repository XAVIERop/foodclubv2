# 💰 Razorpay Split Payments Setup Guide

## Overview

This guide explains how to set up **Razorpay Route** for split payments, so that payments go **directly to cafes** instead of settling in your platform account.

## How Split Payments Work

### Current Flow (All payments to platform):
```
Customer Payment → Your Razorpay Account → Manual Payouts to Cafes
```

### New Flow (Split payments):
```
Customer Payment → Split at Payment Time:
  - Your Bank (Platform): Commission + Delivery Charge
  - Cafe Bank: Order Amount - Commission - Delivery Charge
```

### Example:
- Order Amount: ₹500
- Commission (10%): ₹50
- Delivery Charge: ₹25
- **Your Bank Gets**: ₹50 + ₹25 = ₹75
- **Cafe Bank Gets**: ₹500 - ₹50 - ₹25 = ₹425

## Prerequisites

1. ✅ Razorpay account with **Route API enabled**
2. ✅ Razorpay **live credentials** (Route doesn't work in test mode)
3. ✅ Cafe bank accounts added to `cafe_bank_accounts` table
4. ✅ Razorpay Contacts and Fund Accounts created for each cafe

## Step 1: Enable Razorpay Route

1. Log in to your **Razorpay Dashboard**
2. Go to **Settings → API Keys**
3. Enable **Route API** (contact Razorpay support if not visible)
4. Note: Route API requires approval from Razorpay

## Step 2: Run Database Setup

Run the SQL script to add necessary fields:

```sql
-- Run in Supabase SQL Editor
scripts/setup_razorpay_split_payments.sql
```

This adds:
- `razorpay_fund_account_id` to `cafes` table
- `razorpay_account_verified` to `cafes` table
- Function to calculate payment splits

## Step 3: Create Razorpay Fund Accounts for Cafes

For each cafe, you need to:
1. Create a Razorpay Contact
2. Create a Fund Account (bank account)
3. Store the `fund_account_id` in the `cafes` table

### Option A: Use Existing Edge Function

If you have `razorpay-create-contact` function:

```typescript
// Call from frontend or admin panel
const response = await supabase.functions.invoke('razorpay-create-contact', {
  body: {
    cafeId: 'cafe-uuid',
    accountHolderName: 'Cafe Owner Name',
    accountNumber: '1234567890',
    ifscCode: 'HDFC0001234'
  }
});
```

### Option B: Manual Setup via Razorpay Dashboard

1. Go to Razorpay Dashboard → **Contacts**
2. Create a contact for each cafe
3. Go to **Fund Accounts** → Create bank account
4. Copy the `fund_account_id`
5. Update `cafes` table:

```sql
UPDATE public.cafes 
SET 
  razorpay_fund_account_id = 'fa_xxxxxxxxxxxxx',
  razorpay_account_verified = true
WHERE id = 'cafe-uuid';
```

## Step 4: Update Payment Flow

### 4.1: Update `razorpay-create-order` Function

The order creation doesn't change, but we need to store cafe info for later split.

### 4.2: Create `razorpay-split-payment` Edge Function

This function will be called **after payment is captured** to split the payment.

**File**: `supabase/functions/razorpay-split-payment/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { paymentId, orderId } = await req.json();

    // Get Razorpay credentials
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    // Initialize Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        cafes!inner(
          razorpay_fund_account_id,
          razorpay_account_verified
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    // Check if cafe has Razorpay account
    if (!order.cafes?.razorpay_fund_account_id || !order.cafes?.razorpay_account_verified) {
      console.log('⚠️ Cafe does not have Razorpay account, skipping split');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Cafe does not have verified Razorpay account',
          skip_split: true
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate split amounts
    const totalAmount = parseFloat(order.total_amount);
    const commissionAmount = parseFloat(order.commission_amount || 0);
    const deliveryCharge = parseFloat(order.delivery_charge || 0);
    
    const platformAmount = commissionAmount + deliveryCharge; // Goes to platform
    const cafeAmount = totalAmount - platformAmount; // Goes to cafe

    // Convert to paise
    const cafeAmountPaise = Math.round(cafeAmount * 100);
    const platformAmountPaise = Math.round(platformAmount * 100);

    console.log('💰 Split Payment:', {
      total: totalAmount,
      cafe: cafeAmount,
      platform: platformAmount
    });

    // Create Route transfer to cafe
    const transferResponse = await fetch('https://api.razorpay.com/v1/transfers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`
      },
      body: JSON.stringify({
        account: order.cafes.razorpay_fund_account_id,
        amount: cafeAmountPaise,
        currency: 'INR',
        notes: {
          order_id: orderId,
          order_number: order.order_number,
          transfer_type: 'cafe_payment'
        }
      })
    });

    const transferData = await transferResponse.json();

    if (!transferResponse.ok || transferData.error) {
      throw new Error(`Transfer failed: ${transferData.error?.description || 'Unknown error'}`);
    }

    // Update order with split information
    await supabase
      .from('orders')
      .update({
        payment_split_applied: true,
        cafe_payment_amount: cafeAmount,
        platform_payment_amount: platformAmount,
        razorpay_transfer_id: transferData.id
      })
      .eq('id', orderId);

    return new Response(
      JSON.stringify({
        success: true,
        transfer_id: transferData.id,
        cafe_amount: cafeAmount,
        platform_amount: platformAmount
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Split payment error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

### 4.3: Update Webhook to Trigger Split

Update `razorpay-webhook` function to call split payment after payment is captured:

```typescript
// After payment is captured successfully
if (event === 'payment.captured') {
  // ... existing payment confirmation code ...
  
  // Trigger split payment
  try {
    await supabase.functions.invoke('razorpay-split-payment', {
      body: {
        paymentId: paymentData.id,
        orderId: orderId
      }
    });
  } catch (error) {
    console.error('Split payment failed:', error);
    // Don't fail the payment, just log the error
  }
}
```

## Step 5: Add Columns to Orders Table

```sql
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS payment_split_applied BOOLEAN DEFAULT false;

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS cafe_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS platform_payment_amount DECIMAL(10,2);

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS razorpay_transfer_id TEXT;
```

## Important Notes

### ⚠️ Route API Requirements

1. **Route API must be enabled** in your Razorpay account
2. **Only works in live mode** (not test/sandbox)
3. **Requires approval** from Razorpay (contact support)
4. **Fund accounts must be verified** before transfers

### 💡 Fallback Behavior

If a cafe doesn't have a Razorpay account:
- Payment goes to platform account (current behavior)
- You can manually payout later using existing payout system

### 🔄 Migration Strategy

1. **Phase 1**: Set up Route API and fund accounts for all cafes
2. **Phase 2**: Enable split payments for new orders
3. **Phase 3**: Monitor and verify transfers are working
4. **Phase 4**: Disable manual payouts (optional)

## Verification

### Check Split Payments:

```sql
SELECT 
  o.order_number,
  o.total_amount,
  o.cafe_payment_amount,
  o.platform_payment_amount,
  o.payment_split_applied,
  o.razorpay_transfer_id,
  c.name as cafe_name
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE o.payment_split_applied = true
ORDER BY o.created_at DESC
LIMIT 20;
```

### Check Cafe Razorpay Accounts:

```sql
SELECT 
  c.name,
  c.razorpay_fund_account_id,
  c.razorpay_account_verified,
  CASE 
    WHEN c.razorpay_fund_account_id IS NOT NULL AND c.razorpay_account_verified = true 
    THEN '✅ Ready'
    ELSE '❌ Not Ready'
  END as status
FROM public.cafes c
WHERE c.is_active = true;
```

## Troubleshooting

### Issue: "Route API not enabled"
**Solution**: Contact Razorpay support to enable Route API

### Issue: "Fund account not found"
**Solution**: Verify `razorpay_fund_account_id` is correct in `cafes` table

### Issue: "Transfer failed"
**Solution**: Check Razorpay dashboard → Transfers for error details

### Issue: "Cafe account not verified"
**Solution**: Verify fund account in Razorpay dashboard, then update `razorpay_account_verified = true`

## Support

For Razorpay Route API issues, contact:
- Razorpay Support: support@razorpay.com
- Razorpay Documentation: https://razorpay.com/docs/route/

