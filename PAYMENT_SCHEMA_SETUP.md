# 💳 Payment Database Schema - Setup Complete

**Date:** January 2025  
**Status:** ✅ Ready for Payment Gateway Integration  
**Migration File:** `supabase/migrations/20250110000001_create_payment_schema.sql`

---

## ✅ What Was Created

### 1. **Payment Transactions Table** (`payment_transactions`)
Stores all payment transactions for orders.

**Key Fields:**
- `order_id` - Links to orders table
- `user_id` - Links to user who made payment
- `amount` - Payment amount
- `payment_method` - 'phonepe', 'razorpay', 'cod', etc.
- `gateway` - Payment gateway used
- `gateway_transaction_id` - Transaction ID from gateway
- `status` - 'pending', 'success', 'failed', 'refunded', etc.
- `gateway_response` - Full gateway response (JSONB)
- `refund_amount` - Amount refunded
- `refund_transaction_id` - Refund transaction ID

**Indexes Created:**
- `order_id` - Fast lookups by order
- `user_id` - Fast lookups by user
- `status` - Fast filtering by status
- `gateway_transaction_id` - Fast lookups by gateway ID
- `created_at` - For date range queries
- Composite indexes for common queries

### 2. **Enhanced Subscription History**
Added gateway fields to existing `subscription_history` table:
- `gateway_transaction_id`
- `gateway_response`
- `gateway`

### 3. **Order Payment Status**
Added `payment_status` column to `orders` table:
- 'pending', 'paid', 'failed', 'refunded'

### 4. **Database Functions**
- `update_payment_status()` - Update payment status (for webhooks)
- `create_payment_refund()` - Create refunds

### 5. **Security (RLS Policies)**
- Users can view their own payments
- Users can create their own payments
- Service role can update payments (for webhooks)
- Cafe owners can view payments for their orders

### 6. **TypeScript Types**
Created `src/types/payment.ts` with:
- `PaymentTransaction` interface
- `PaymentStatus` type
- `PaymentMethod` type
- `PaymentGateway` type
- Helper interfaces for creating/updating payments

---

## 🚀 How to Apply the Migration

### Option 1: Using Supabase CLI (Recommended)
```bash
# Make sure you're in the project root
cd /Users/pv/MUJFOODCLUB

# Apply the migration
supabase db push

# Or if using local development
supabase migration up
```

### Option 2: Using Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to "SQL Editor"
3. Copy the contents of `supabase/migrations/20250110000001_create_payment_schema.sql`
4. Paste and run the SQL

### Option 3: Manual Application
1. Open Supabase SQL Editor
2. Run the migration file manually
3. Verify tables were created

---

## ✅ Verification Steps

After applying the migration, verify it worked:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'payment_transactions';

-- Check table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'payment_transactions'
ORDER BY ordinal_position;

-- Check indexes
SELECT indexname 
FROM pg_indexes 
WHERE tablename = 'payment_transactions';

-- Check RLS policies
SELECT policyname 
FROM pg_policies 
WHERE tablename = 'payment_transactions';
```

---

## 📝 How to Use

### Creating a Payment Transaction

```typescript
import { supabase } from '@/integrations/supabase/client';
import { CreatePaymentTransactionInput } from '@/types/payment';

async function createPaymentTransaction(data: CreatePaymentTransactionInput) {
  const { data: transaction, error } = await supabase
    .from('payment_transactions')
    .insert({
      order_id: data.order_id,
      user_id: data.user_id,
      amount: data.amount,
      currency: data.currency || 'INR',
      payment_method: data.payment_method,
      gateway: data.gateway,
      gateway_order_id: data.gateway_order_id,
      status: 'pending',
      metadata: data.metadata,
      notes: data.notes,
      expires_at: data.expires_at
    })
    .select()
    .single();

  if (error) throw error;
  return transaction;
}
```

### Updating Payment Status (from Webhook)

```typescript
import { supabase } from '@/integrations/supabase/client';

async function updatePaymentStatus(
  transactionId: string,
  status: PaymentStatus,
  gatewayTransactionId?: string,
  gatewayResponse?: Record<string, any>
) {
  const { error } = await supabase.rpc('update_payment_status', {
    p_transaction_id: transactionId,
    p_status: status,
    p_gateway_response: gatewayResponse,
    p_failure_reason: null
  });

  if (error) throw error;
}
```

### Creating a Refund

```typescript
async function createRefund(
  transactionId: string,
  refundAmount: number,
  refundTransactionId: string,
  refundReason?: string
) {
  const { error } = await supabase.rpc('create_payment_refund', {
    p_transaction_id: transactionId,
    p_refund_amount: refundAmount,
    p_refund_transaction_id: refundTransactionId,
    p_refund_reason: refundReason
  });

  if (error) throw error;
}
```

### Querying Payment Transactions

```typescript
// Get payment for an order
async function getPaymentByOrder(orderId: string) {
  const { data, error } = await supabase
    .from('payment_transactions')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error) throw error;
  return data;
}

// Get user's payment history
async function getUserPayments(userId: string) {
  const { data, error } = await supabase
    .from('payment_transactions')
    .select('*, order:orders(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}
```

---

## 🔐 Security Notes

1. **RLS Policies**: All tables have Row Level Security enabled
2. **Service Role**: Webhook handlers need service role to update payments
3. **User Access**: Users can only see their own payments
4. **Cafe Owners**: Can see payments for their cafe's orders

---

## 📊 Database Schema Diagram

```
orders
  ├── id (UUID)
  ├── payment_status (TEXT)
  └── payment_method (TEXT)

payment_transactions
  ├── id (UUID) PK
  ├── order_id (UUID) FK → orders.id
  ├── user_id (UUID) FK → profiles.id
  ├── amount (DECIMAL)
  ├── payment_method (TEXT)
  ├── gateway (TEXT)
  ├── gateway_transaction_id (TEXT)
  ├── status (TEXT)
  ├── gateway_response (JSONB)
  ├── refund_amount (DECIMAL)
  └── ... (timestamps, metadata)

subscription_history (existing)
  ├── id (UUID) PK
  ├── cafe_id (UUID) FK → cafes.id
  ├── amount (DECIMAL)
  ├── gateway_transaction_id (TEXT) [NEW]
  ├── gateway_response (JSONB) [NEW]
  └── gateway (TEXT) [NEW]
```

---

## 🎯 Next Steps

1. **Apply the Migration**
   - Run the migration file in Supabase
   - Verify tables were created

2. **Test the Schema**
   - Create a test payment transaction
   - Verify RLS policies work
   - Test the functions

3. **Integrate with Payment Gateway**
   - When bank details are ready
   - Implement PhonePe/Razorpay integration
   - Use these tables to store transactions

4. **Update Order Flow**
   - Modify checkout to create payment transaction
   - Update order status based on payment
   - Handle webhooks to update payment status

---

## 📝 Notes

- **No Bank Details Needed**: This schema can be created now
- **Ready for Integration**: When payment gateway is ready, just use these tables
- **TypeScript Types**: Already created in `src/types/payment.ts`
- **RLS Enabled**: Security is built-in
- **Indexes**: Optimized for common queries

---

**Status:** ✅ Schema ready, waiting for payment gateway integration









