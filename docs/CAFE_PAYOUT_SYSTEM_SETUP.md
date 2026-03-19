# 🏦 Cafe Automatic Payout System Setup Guide

## Overview

This system automatically transfers funds to cafes' bank accounts after deducting:
- **Commission**: 10% for off-campus cafes (stored in `orders.commission_amount`)
- **Delivery Charges**: ₹10 for GHS cafes, ₹25/₹40/₹60 for off-campus based on distance

## Prerequisites

1. ✅ Razorpay account with live credentials
2. ✅ Razorpay Payouts enabled in your Razorpay dashboard
3. ✅ Completed orders with commission and delivery charges calculated

---

## Step 1: Run Database Setup Script

Run the SQL script to create the necessary tables:

```bash
# Run in Supabase SQL Editor
scripts/setup_cafe_payout_system.sql
```

This creates:
- `cafe_bank_accounts` - Stores cafe bank account details
- `cafe_payouts` - Tracks payout history
- Functions to calculate earnings and create payout records

---

## Step 2: Add Bank Account Details for Cafes

### Option A: Via Supabase Dashboard (Manual)

1. Go to Supabase Dashboard → Table Editor → `cafe_bank_accounts`
2. Insert a new record for each cafe:
   ```sql
   INSERT INTO public.cafe_bank_accounts (
       cafe_id,
       account_holder_name,
       account_number,
       ifsc_code,
       bank_name
   ) VALUES (
       'cafe-uuid-here',
       'Cafe Owner Name',
       '1234567890',
       'HDFC0001234',
       'HDFC Bank'
   );
   ```

### Option B: Via Frontend (Recommended)

Create a form in the POS Dashboard where cafe owners can add their bank account details.

---

## Step 3: Create Razorpay Contact and Fund Account

Before processing payouts, you need to create Razorpay contacts and fund accounts for each cafe.

### Create Edge Function: `razorpay-create-contact`

This function creates a Razorpay contact for a cafe.

**File**: `supabase/functions/razorpay-create-contact/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { cafeId, accountHolderName, accountNumber, ifscCode } = await req.json();
    
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    
    // Create Razorpay contact
    const contactResponse = await fetch('https://api.razorpay.com/v1/contacts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: accountHolderName,
        email: `cafe-${cafeId}@mujfoodclub.in`, // Use cafe ID in email
        contact: accountNumber, // Phone number
        type: 'vendor',
        reference_id: cafeId,
      }),
    });
    
    const contactData = await contactResponse.json();
    
    // Create fund account
    const fundAccountResponse = await fetch('https://api.razorpay.com/v1/fund_accounts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contact_id: contactData.id,
        account_type: 'bank_account',
        bank_account: {
          name: accountHolderName,
          ifsc: ifscCode,
          account_number: accountNumber,
        },
      }),
    });
    
    const fundAccountData = await fundAccountResponse.json();
    
    // Update cafe_bank_accounts table
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    await supabase
      .from('cafe_bank_accounts')
      .update({
        razorpay_contact_id: contactData.id,
        razorpay_fund_account_id: fundAccountData.id,
        is_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq('cafe_id', cafeId)
      .eq('account_number', accountNumber)
      .eq('ifsc_code', ifscCode);
    
    return new Response(
      JSON.stringify({
        success: true,
        contact_id: contactData.id,
        fund_account_id: fundAccountData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 4: Create Payout Processing Edge Function

**File**: `supabase/functions/razorpay-process-payout/index.ts`

This function processes payouts to cafes using Razorpay's Payouts API.

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { payoutId } = await req.json();
    
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // Get payout details
    const { data: payout, error: payoutError } = await supabase
      .from('cafe_payouts')
      .select(`
        *,
        cafe_bank_accounts!inner(razorpay_fund_account_id, is_verified)
      `)
      .eq('id', payoutId)
      .eq('status', 'pending')
      .single();
    
    if (payoutError || !payout) {
      throw new Error('Payout not found or already processed');
    }
    
    if (!payout.cafe_bank_accounts[0]?.razorpay_fund_account_id) {
      throw new Error('Cafe bank account not linked to Razorpay');
    }
    
    if (!payout.cafe_bank_accounts[0]?.is_verified) {
      throw new Error('Cafe bank account not verified');
    }
    
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    
    // Create Razorpay payout
    const payoutResponse = await fetch('https://api.razorpay.com/v1/payouts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_number: '2323230000000000', // Your Razorpay account number
        fund_account_id: payout.cafe_bank_accounts[0].razorpay_fund_account_id,
        amount: Math.round(payout.net_payout_amount * 100), // Convert to paise
        currency: 'INR',
        mode: 'IMPS', // or 'NEFT', 'RTGS'
        purpose: 'payout',
        queue_if_low_balance: true,
        reference_id: `PAYOUT-${payoutId}`,
        narration: `Payout for ${payout.cafe_id} - Period: ${payout.payout_period_start} to ${payout.payout_period_end}`,
      }),
    });
    
    const payoutData = await payoutResponse.json();
    
    if (!payoutResponse.ok) {
      throw new Error(payoutData.error?.description || 'Payout failed');
    }
    
    // Update payout record
    await supabase
      .from('cafe_payouts')
      .update({
        razorpay_payout_id: payoutData.id,
        razorpay_status: payoutData.status,
        status: payoutData.status === 'queued' ? 'processing' : 'completed',
        processed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', payoutId);
    
    return new Response(
      JSON.stringify({
        success: true,
        payout_id: payoutData.id,
        status: payoutData.status,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 5: Create Scheduled Payout Job

Create a cron job that runs daily/weekly to:
1. Calculate earnings for each cafe
2. Create payout records
3. Process payouts via Razorpay

**File**: `supabase/functions/process-daily-payouts/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // Calculate period (e.g., last 7 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7); // Last 7 days
    
    // Get all cafes with verified bank accounts
    const { data: cafes, error: cafesError } = await supabase
      .from('cafe_bank_accounts')
      .select('cafe_id')
      .eq('is_active', true)
      .eq('is_verified', true);
    
    if (cafesError) throw cafesError;
    
    const results = [];
    
    for (const cafe of cafes || []) {
      // Create payout record
      const { data: payoutId, error: payoutError } = await supabase.rpc(
        'create_cafe_payout',
        {
          p_cafe_id: cafe.cafe_id,
          p_start_date: startDate.toISOString(),
          p_end_date: endDate.toISOString(),
        }
      );
      
      if (payoutError) {
        results.push({ cafe_id: cafe.cafe_id, error: payoutError.message });
        continue;
      }
      
      if (!payoutId) {
        results.push({ cafe_id: cafe.cafe_id, message: 'No earnings to payout' });
        continue;
      }
      
      // Process payout via Razorpay
      const payoutResponse = await fetch(
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/razorpay-process-payout`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ payoutId }),
        }
      );
      
      const payoutResult = await payoutResponse.json();
      results.push({ cafe_id: cafe.cafe_id, payout_id: payoutId, ...payoutResult });
    }
    
    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 6: Schedule the Cron Job

Use Supabase's `pg_cron` extension to schedule daily payouts:

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily payout processing at 2 AM IST (8:30 PM UTC previous day)
SELECT cron.schedule(
    'process-daily-cafe-payouts',
    '30 20 * * *', -- 8:30 PM UTC = 2:00 AM IST
    $$
    SELECT net.http_post(
        url := 'https://your-project-id.supabase.co/functions/v1/process-daily-payouts',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
        ),
        body := '{}'::jsonb
    ) AS request_id;
    $$
);
```

---

## Step 7: Manual Payout Processing (Optional)

Create an admin dashboard page to manually trigger payouts for specific cafes or periods.

---

## Important Notes

1. **Razorpay Account Number**: Replace `'2323230000000000'` with your actual Razorpay account number (found in Razorpay Dashboard → Settings → Account & Settings)

2. **Minimum Payout Amount**: Razorpay may have minimum payout amounts. Check Razorpay documentation.

3. **Payout Modes**: 
   - `IMPS` - Instant (fees apply)
   - `NEFT` - Next day (lower fees)
   - `RTGS` - For large amounts

4. **Testing**: Use Razorpay test mode first before going live.

5. **Error Handling**: Implement retry logic for failed payouts.

---

## Testing Checklist

- [ ] Run database setup script
- [ ] Add bank account for a test cafe
- [ ] Create Razorpay contact and fund account
- [ ] Verify fund account in Razorpay dashboard
- [ ] Create a test payout record
- [ ] Process payout manually
- [ ] Verify payout in Razorpay dashboard
- [ ] Set up cron job for automatic payouts
- [ ] Monitor payout statuses

---

## Support

For Razorpay Payouts API documentation:
- https://razorpay.com/docs/payments/payouts/

For issues, check:
- Supabase Edge Function logs
- Razorpay Dashboard → Payouts section
- `cafe_payouts` table for status updates


## Overview

This system automatically transfers funds to cafes' bank accounts after deducting:
- **Commission**: 10% for off-campus cafes (stored in `orders.commission_amount`)
- **Delivery Charges**: ₹10 for GHS cafes, ₹25/₹40/₹60 for off-campus based on distance

## Prerequisites

1. ✅ Razorpay account with live credentials
2. ✅ Razorpay Payouts enabled in your Razorpay dashboard
3. ✅ Completed orders with commission and delivery charges calculated

---

## Step 1: Run Database Setup Script

Run the SQL script to create the necessary tables:

```bash
# Run in Supabase SQL Editor
scripts/setup_cafe_payout_system.sql
```

This creates:
- `cafe_bank_accounts` - Stores cafe bank account details
- `cafe_payouts` - Tracks payout history
- Functions to calculate earnings and create payout records

---

## Step 2: Add Bank Account Details for Cafes

### Option A: Via Supabase Dashboard (Manual)

1. Go to Supabase Dashboard → Table Editor → `cafe_bank_accounts`
2. Insert a new record for each cafe:
   ```sql
   INSERT INTO public.cafe_bank_accounts (
       cafe_id,
       account_holder_name,
       account_number,
       ifsc_code,
       bank_name
   ) VALUES (
       'cafe-uuid-here',
       'Cafe Owner Name',
       '1234567890',
       'HDFC0001234',
       'HDFC Bank'
   );
   ```

### Option B: Via Frontend (Recommended)

Create a form in the POS Dashboard where cafe owners can add their bank account details.

---

## Step 3: Create Razorpay Contact and Fund Account

Before processing payouts, you need to create Razorpay contacts and fund accounts for each cafe.

### Create Edge Function: `razorpay-create-contact`

This function creates a Razorpay contact for a cafe.

**File**: `supabase/functions/razorpay-create-contact/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { cafeId, accountHolderName, accountNumber, ifscCode } = await req.json();
    
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    
    // Create Razorpay contact
    const contactResponse = await fetch('https://api.razorpay.com/v1/contacts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: accountHolderName,
        email: `cafe-${cafeId}@mujfoodclub.in`, // Use cafe ID in email
        contact: accountNumber, // Phone number
        type: 'vendor',
        reference_id: cafeId,
      }),
    });
    
    const contactData = await contactResponse.json();
    
    // Create fund account
    const fundAccountResponse = await fetch('https://api.razorpay.com/v1/fund_accounts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contact_id: contactData.id,
        account_type: 'bank_account',
        bank_account: {
          name: accountHolderName,
          ifsc: ifscCode,
          account_number: accountNumber,
        },
      }),
    });
    
    const fundAccountData = await fundAccountResponse.json();
    
    // Update cafe_bank_accounts table
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    await supabase
      .from('cafe_bank_accounts')
      .update({
        razorpay_contact_id: contactData.id,
        razorpay_fund_account_id: fundAccountData.id,
        is_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq('cafe_id', cafeId)
      .eq('account_number', accountNumber)
      .eq('ifsc_code', ifscCode);
    
    return new Response(
      JSON.stringify({
        success: true,
        contact_id: contactData.id,
        fund_account_id: fundAccountData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 4: Create Payout Processing Edge Function

**File**: `supabase/functions/razorpay-process-payout/index.ts`

This function processes payouts to cafes using Razorpay's Payouts API.

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { payoutId } = await req.json();
    
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // Get payout details
    const { data: payout, error: payoutError } = await supabase
      .from('cafe_payouts')
      .select(`
        *,
        cafe_bank_accounts!inner(razorpay_fund_account_id, is_verified)
      `)
      .eq('id', payoutId)
      .eq('status', 'pending')
      .single();
    
    if (payoutError || !payout) {
      throw new Error('Payout not found or already processed');
    }
    
    if (!payout.cafe_bank_accounts[0]?.razorpay_fund_account_id) {
      throw new Error('Cafe bank account not linked to Razorpay');
    }
    
    if (!payout.cafe_bank_accounts[0]?.is_verified) {
      throw new Error('Cafe bank account not verified');
    }
    
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    
    // Create Razorpay payout
    const payoutResponse = await fetch('https://api.razorpay.com/v1/payouts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_number: '2323230000000000', // Your Razorpay account number
        fund_account_id: payout.cafe_bank_accounts[0].razorpay_fund_account_id,
        amount: Math.round(payout.net_payout_amount * 100), // Convert to paise
        currency: 'INR',
        mode: 'IMPS', // or 'NEFT', 'RTGS'
        purpose: 'payout',
        queue_if_low_balance: true,
        reference_id: `PAYOUT-${payoutId}`,
        narration: `Payout for ${payout.cafe_id} - Period: ${payout.payout_period_start} to ${payout.payout_period_end}`,
      }),
    });
    
    const payoutData = await payoutResponse.json();
    
    if (!payoutResponse.ok) {
      throw new Error(payoutData.error?.description || 'Payout failed');
    }
    
    // Update payout record
    await supabase
      .from('cafe_payouts')
      .update({
        razorpay_payout_id: payoutData.id,
        razorpay_status: payoutData.status,
        status: payoutData.status === 'queued' ? 'processing' : 'completed',
        processed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', payoutId);
    
    return new Response(
      JSON.stringify({
        success: true,
        payout_id: payoutData.id,
        status: payoutData.status,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 5: Create Scheduled Payout Job

Create a cron job that runs daily/weekly to:
1. Calculate earnings for each cafe
2. Create payout records
3. Process payouts via Razorpay

**File**: `supabase/functions/process-daily-payouts/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    // Calculate period (e.g., last 7 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7); // Last 7 days
    
    // Get all cafes with verified bank accounts
    const { data: cafes, error: cafesError } = await supabase
      .from('cafe_bank_accounts')
      .select('cafe_id')
      .eq('is_active', true)
      .eq('is_verified', true);
    
    if (cafesError) throw cafesError;
    
    const results = [];
    
    for (const cafe of cafes || []) {
      // Create payout record
      const { data: payoutId, error: payoutError } = await supabase.rpc(
        'create_cafe_payout',
        {
          p_cafe_id: cafe.cafe_id,
          p_start_date: startDate.toISOString(),
          p_end_date: endDate.toISOString(),
        }
      );
      
      if (payoutError) {
        results.push({ cafe_id: cafe.cafe_id, error: payoutError.message });
        continue;
      }
      
      if (!payoutId) {
        results.push({ cafe_id: cafe.cafe_id, message: 'No earnings to payout' });
        continue;
      }
      
      // Process payout via Razorpay
      const payoutResponse = await fetch(
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/razorpay-process-payout`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ payoutId }),
        }
      );
      
      const payoutResult = await payoutResponse.json();
      results.push({ cafe_id: cafe.cafe_id, payout_id: payoutId, ...payoutResult });
    }
    
    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Step 6: Schedule the Cron Job

Use Supabase's `pg_cron` extension to schedule daily payouts:

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily payout processing at 2 AM IST (8:30 PM UTC previous day)
SELECT cron.schedule(
    'process-daily-cafe-payouts',
    '30 20 * * *', -- 8:30 PM UTC = 2:00 AM IST
    $$
    SELECT net.http_post(
        url := 'https://your-project-id.supabase.co/functions/v1/process-daily-payouts',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
        ),
        body := '{}'::jsonb
    ) AS request_id;
    $$
);
```

---

## Step 7: Manual Payout Processing (Optional)

Create an admin dashboard page to manually trigger payouts for specific cafes or periods.

---

## Important Notes

1. **Razorpay Account Number**: Replace `'2323230000000000'` with your actual Razorpay account number (found in Razorpay Dashboard → Settings → Account & Settings)

2. **Minimum Payout Amount**: Razorpay may have minimum payout amounts. Check Razorpay documentation.

3. **Payout Modes**: 
   - `IMPS` - Instant (fees apply)
   - `NEFT` - Next day (lower fees)
   - `RTGS` - For large amounts

4. **Testing**: Use Razorpay test mode first before going live.

5. **Error Handling**: Implement retry logic for failed payouts.

---

## Testing Checklist

- [ ] Run database setup script
- [ ] Add bank account for a test cafe
- [ ] Create Razorpay contact and fund account
- [ ] Verify fund account in Razorpay dashboard
- [ ] Create a test payout record
- [ ] Process payout manually
- [ ] Verify payout in Razorpay dashboard
- [ ] Set up cron job for automatic payouts
- [ ] Monitor payout statuses

---

## Support

For Razorpay Payouts API documentation:
- https://razorpay.com/docs/payments/payouts/

For issues, check:
- Supabase Edge Function logs
- Razorpay Dashboard → Payouts section
- `cafe_payouts` table for status updates











