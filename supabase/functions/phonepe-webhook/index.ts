// PhonePe Webhook Handler
// Receives payment status updates from PhonePe
// Verifies webhook signature and updates payment transaction status

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Helper function to create SHA-256 hash
async function sha256Hash(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PhonePeWebhookPayload {
  code?: string;
  message?: string;
  data?: {
    merchantId?: string;
    merchantTransactionId?: string;
    transactionId?: string;
    amount?: number;
    state?: string;
    responseCode?: string;
    responseMessage?: string;
  };
}

function toPaise(amount: unknown): number | null {
  const parsed = typeof amount === 'number' ? amount : Number.parseFloat(String(amount));
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100);
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('📱 [PhonePe Webhook] Received webhook request');

    // Get PhonePe configuration from environment
    const saltKey = Deno.env.get('PHONEPE_SALT_KEY');
    const saltIndex = parseInt(Deno.env.get('PHONEPE_SALT_INDEX') || '1', 10);

    if (!saltKey) {
      console.error('❌ [PhonePe Webhook] PHONEPE_SALT_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'PhonePe not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get X-VERIFY header for signature verification
    const xVerifyHeader = req.headers.get('X-VERIFY');
    if (!xVerifyHeader) {
      console.error('❌ [PhonePe Webhook] Missing X-VERIFY header');
      return new Response(
        JSON.stringify({ error: 'Missing signature header' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Read request body
    const body = await req.text();
    console.log('📱 [PhonePe Webhook] Received request body', { bytes: body.length });

    // Verify webhook signature
    const [receivedHash, receivedIndex] = xVerifyHeader.split('###');
    const stringToHash = body + saltKey;
    const calculatedHash = await sha256Hash(stringToHash);

    if (calculatedHash !== receivedHash || receivedIndex !== saltIndex.toString()) {
      console.error('❌ [PhonePe Webhook] Invalid signature');
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ [PhonePe Webhook] Signature verified');

    // Parse webhook payload
    const payload: PhonePeWebhookPayload = JSON.parse(body);
    console.log('📱 [PhonePe Webhook] Payload received', {
      code: payload.code,
      hasData: !!payload.data,
      state: payload.data?.state,
      merchantTransactionId: payload.data?.merchantTransactionId,
      transactionId: payload.data?.transactionId,
    });

    // Extract transaction details
    const merchantTransactionId = payload.data?.merchantTransactionId;
    const transactionId = payload.data?.transactionId;
    const amount = payload.data?.amount; // Amount in paise
    const state = payload.data?.state;
    const responseCode = payload.data?.responseCode;

    if (!merchantTransactionId) {
      console.error('❌ [PhonePe Webhook] Missing merchantTransactionId');
      return new Response(
        JSON.stringify({ error: 'Missing merchantTransactionId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Extract order ID from merchant transaction ID (format: TXN_{orderId}_{timestamp})
    const orderIdMatch = merchantTransactionId.match(/TXN_(.+?)_\d+$/);
    const orderId = orderIdMatch ? orderIdMatch[1] : null;

    if (!orderId) {
      console.error('❌ [PhonePe Webhook] Could not extract order ID from:', merchantTransactionId);
      return new Response(
        JSON.stringify({ error: 'Invalid transaction ID format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Map PhonePe status to our payment status
    const statusMap: Record<string, 'success' | 'failed' | 'pending' | 'processing'> = {
      'PAYMENT_SUCCESS': 'success',
      'PAYMENT_ERROR': 'failed',
      'PAYMENT_PENDING': 'pending',
      'PAYMENT_AUTHORIZED': 'processing'
    };

    const paymentStatus = statusMap[state || ''] || 'pending';
    const isSuccess = paymentStatus === 'success';

    console.log('📱 [PhonePe Webhook] Processing payment update:', {
      orderId,
      merchantTransactionId,
      transactionId,
      status: paymentStatus,
      amount
    });

    // Find existing transaction by gateway_order_id first
    const { data: existingTransaction, error: findError } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('gateway', 'phonepe')
      .eq('gateway_order_id', merchantTransactionId)
      .single();

    if (findError && findError.code !== 'PGRST116') { // PGRST116 = not found
      console.error('❌ [PhonePe Webhook] Error finding transaction:', findError);
    }

    // Fetch canonical order row and validate amount before success updates
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, total_amount')
      .eq('id', orderId)
      .single();

    if (orderError || !orderData) {
      console.error('❌ [PhonePe Webhook] Order not found:', orderError);
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (isSuccess) {
      if (typeof amount !== 'number') {
        console.error('❌ [PhonePe Webhook] Missing amount for successful payment');
        return new Response(
          JSON.stringify({ error: 'Missing amount in successful payment webhook' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const paidAmountPaise = amount;
      const canonicalOrderAmountPaise = toPaise(orderData.total_amount);
      const existingTxAmountPaise = existingTransaction ? toPaise(existingTransaction.amount) : null;

      if (canonicalOrderAmountPaise === null) {
        console.error('❌ [PhonePe Webhook] Invalid canonical order amount:', orderData.total_amount);
        return new Response(
          JSON.stringify({ error: 'Invalid canonical order amount' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (paidAmountPaise !== canonicalOrderAmountPaise) {
        console.error('❌ [PhonePe Webhook] Order amount mismatch', {
          paidAmountPaise,
          canonicalOrderAmountPaise
        });
        return new Response(
          JSON.stringify({ error: 'Paid amount does not match canonical order amount' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (existingTxAmountPaise !== null && paidAmountPaise !== existingTxAmountPaise) {
        console.error('❌ [PhonePe Webhook] Transaction amount mismatch', {
          paidAmountPaise,
          existingTxAmountPaise
        });
        return new Response(
          JSON.stringify({ error: 'Paid amount does not match transaction amount' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Update or create payment transaction
    const transactionData = {
      order_id: orderId,
      gateway_transaction_id: transactionId,
      gateway_order_id: merchantTransactionId,
      amount: isSuccess ? (toPaise(orderData.total_amount)! / 100) : (amount ? amount / 100 : null), // Canonical amount on success
      status: paymentStatus,
      gateway_response: payload,
      paid_at: isSuccess ? new Date().toISOString() : null,
      failure_reason: !isSuccess ? payload.data?.responseMessage || payload.message : null,
      failure_code: !isSuccess ? responseCode : null,
      updated_at: new Date().toISOString()
    };

    if (existingTransaction) {
      // Update existing transaction
      const { error: updateError } = await supabase
        .from('payment_transactions')
        .update(transactionData)
        .eq('id', existingTransaction.id);

      if (updateError) {
        console.error('❌ [PhonePe Webhook] Error updating transaction:', updateError);
        throw updateError;
      }

      console.log('✅ [PhonePe Webhook] Payment transaction updated');
    } else {
      // Create new transaction (shouldn't happen, but handle it)
      if (orderData) {
        const { error: insertError } = await supabase
          .from('payment_transactions')
          .insert({
            ...transactionData,
            user_id: orderData.user_id,
            payment_method: 'phonepe',
            gateway: 'phonepe',
            currency: 'INR'
          });

        if (insertError) {
          console.error('❌ [PhonePe Webhook] Error creating transaction:', insertError);
          throw insertError;
        }

        console.log('✅ [PhonePe Webhook] Payment transaction created');
      }
    }

    // Update order payment status if payment successful
    if (isSuccess) {
      const { error: orderUpdateError } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          payment_method: 'phonepe',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (orderUpdateError) {
        console.error('❌ [PhonePe Webhook] Error updating order:', orderUpdateError);
      } else {
        console.log('✅ [PhonePe Webhook] Order payment status updated to paid');
      }
    }

    // Return success response to PhonePe
    return new Response(
      JSON.stringify({ success: true, message: 'Webhook processed successfully' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [PhonePe Webhook] Error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

