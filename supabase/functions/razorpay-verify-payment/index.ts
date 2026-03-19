// Razorpay Verify Payment Edge Function
// Verifies payment signature and updates payment status

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VerifyPaymentRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  orderId: string; // Our order ID
}

function isFreshWindow(createdAt: string | null | undefined, windowMs: number): boolean {
  if (!createdAt) return false;
  const ageMs = Date.now() - new Date(createdAt).getTime();
  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= windowMs;
}

function toPaise(amount: unknown): number | null {
  const parsed = typeof amount === 'number' ? amount : Number.parseFloat(String(amount));
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100);
}

// Helper function to create HMAC SHA256
async function hmacSha256(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(data)
  );

  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('💳 [Razorpay Verify Payment] Received request');

    // Get Razorpay configuration from environment
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    // Validate configuration
    if (!keyId || !keySecret) {
      console.error('❌ [Razorpay Verify Payment] Missing required configuration');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Razorpay not configured. Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const request: VerifyPaymentRequest = await req.json();
    console.log('💳 [Razorpay Verify Payment] Request:', {
      orderId: request.orderId,
      razorpayOrderId: request.razorpayOrderId,
      razorpayPaymentId: request.razorpayPaymentId
    });

    // Validate request
    if (!request.razorpayOrderId || !request.razorpayPaymentId || !request.razorpaySignature || !request.orderId) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Missing required fields: razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify signature
    // Razorpay signature format: HMAC SHA256(order_id + "|" + payment_id, key_secret)
    const message = `${request.razorpayOrderId}|${request.razorpayPaymentId}`;
    const generatedSignature = await hmacSha256(message, keySecret);

    const isValid = generatedSignature === request.razorpaySignature;

    console.log('💳 [Razorpay Verify Payment] Signature verification:', {
      isValid,
      expected: generatedSignature.substring(0, 10) + '...',
      received: request.razorpaySignature.substring(0, 10) + '...'
    });

    if (!isValid) {
      console.error('❌ [Razorpay Verify Payment] Invalid signature');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid payment signature'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Authenticate caller (if JWT provided) for order ownership checks.
    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    let callerId: string | null = null;
    let callerRole: string | null = null;
    if (jwt) {
      const { data: authData, error: authError } = await supabase.auth.getUser(jwt);
      if (authError) {
        console.warn('⚠️ [Razorpay Verify Payment] JWT present but invalid:', authError.message);
      } else {
        callerId = authData?.user?.id || null;
        if (callerId) {
          const { data: callerProfile } = await supabase
            .from('profiles')
            .select('user_type')
            .eq('id', callerId)
            .maybeSingle();
          callerRole = callerProfile?.user_type || null;
        }
      }
    }

    // Fetch canonical order details
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, total_amount, payment_status, created_at')
      .eq('id', request.orderId)
      .single();

    if (orderError || !orderData) {
      console.error('❌ [Razorpay Verify Payment] Order not found:', orderError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authorization:
    // - Authenticated users must own the order (or be super_admin).
    // - Unauthenticated flow is allowed only for fresh guest orders.
    const isSuperAdmin = callerRole === 'super_admin';
    const isOwner = !!callerId && !!orderData.user_id && callerId === orderData.user_id;
    if (!callerId) {
      const allowGuestVerify = !orderData.user_id && isFreshWindow(orderData.created_at, 20 * 60 * 1000);
      if (!allowGuestVerify) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Authentication required for this order'
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else if (!isOwner && !isSuperAdmin) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Forbidden: order ownership mismatch'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get payment transaction
    const { data: transactionData, error: transactionError } = await supabase
      .from('payment_transactions')
      .select('id, order_id, user_id, amount, currency, status, gateway_transaction_id, paid_at')
      .eq('order_id', request.orderId)
      .eq('gateway', 'razorpay')
      .eq('gateway_order_id', request.razorpayOrderId)
      .single();

    if (transactionError || !transactionData) {
      console.error('❌ [Razorpay Verify Payment] Transaction not found:', transactionError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment transaction not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Anti-abuse/idempotency: short-circuit repeated verify attempts once paid.
    if (transactionData.status === 'success' && orderData.payment_status === 'paid') {
      return new Response(
        JSON.stringify({
          success: true,
          transaction_id: transactionData.id,
          order_id: request.orderId,
          payment_id: transactionData.gateway_transaction_id || request.razorpayPaymentId,
          already_verified: true
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (transactionData.order_id !== orderData.id) {
      console.error('❌ [Razorpay Verify Payment] Order/transaction mismatch');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order/transaction mismatch'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate payment details directly from Razorpay before marking success
    const authString = btoa(`${keyId}:${keySecret}`);
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${request.razorpayPaymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${authString}`
      }
    });
    const paymentData = await paymentResponse.json();

    if (!paymentResponse.ok || paymentData?.error) {
      console.error('❌ [Razorpay Verify Payment] Failed to fetch payment details:', paymentData?.error || paymentData);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Unable to verify payment details with Razorpay'
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (paymentData.order_id !== request.razorpayOrderId) {
      console.error('❌ [Razorpay Verify Payment] Razorpay order mismatch', {
        expected: request.razorpayOrderId,
        actual: paymentData.order_id
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment does not belong to the requested Razorpay order'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const transactionAmountPaise = toPaise(transactionData.amount);
    const orderAmountPaise = toPaise(orderData.total_amount);
    const paidAmountPaise = typeof paymentData.amount === 'number' ? paymentData.amount : Number.parseInt(String(paymentData.amount), 10);
    const paymentCurrency = String(paymentData.currency || '').toUpperCase();
    const transactionCurrency = String(transactionData.currency || '').toUpperCase();

    if (!Number.isFinite(paidAmountPaise) || transactionAmountPaise === null || orderAmountPaise === null) {
      console.error('❌ [Razorpay Verify Payment] Invalid amount data', {
        paidAmountPaise,
        transactionAmountPaise,
        orderAmountPaise
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid amount data for payment verification'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (paymentCurrency !== 'INR' || transactionCurrency !== 'INR') {
      console.error('❌ [Razorpay Verify Payment] Currency mismatch', {
        paymentCurrency,
        transactionCurrency
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Currency mismatch while verifying payment'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (paidAmountPaise !== transactionAmountPaise || paidAmountPaise !== orderAmountPaise) {
      console.error('❌ [Razorpay Verify Payment] Amount mismatch', {
        paidAmountPaise,
        transactionAmountPaise,
        orderAmountPaise
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Paid amount does not match canonical order amount'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const razorpayStatus = String(paymentData.status || '').toLowerCase();
    if (razorpayStatus !== 'captured') {
      console.warn('⚠️ [Razorpay Verify Payment] Payment not captured yet', {
        status: razorpayStatus
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment is not captured yet',
          status: razorpayStatus
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update payment transaction
    const { error: updateError } = await supabase
      .from('payment_transactions')
      .update({
        gateway_transaction_id: request.razorpayPaymentId,
        status: 'success',
        paid_at: new Date().toISOString(),
        gateway_response: {
          razorpay_order_id: request.razorpayOrderId,
          razorpay_payment_id: request.razorpayPaymentId,
          signature: request.razorpaySignature,
          verified: true,
          razorpay_payment: {
            id: paymentData.id,
            status: paymentData.status,
            amount: paymentData.amount,
            currency: paymentData.currency
          }
        }
      })
      .eq('id', transactionData.id);

    if (updateError) {
      console.error('❌ [Razorpay Verify Payment] Error updating transaction:', updateError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to update payment transaction'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update order payment status
    const { error: orderUpdateError } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        payment_method: 'razorpay'
      })
      .eq('id', request.orderId);

    if (orderUpdateError) {
      console.error('❌ [Razorpay Verify Payment] Error updating order:', orderUpdateError);
      // Continue anyway - payment is verified
    }

    console.log('✅ [Razorpay Verify Payment] Payment verified and updated successfully');

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        transaction_id: transactionData.id,
        order_id: request.orderId,
        payment_id: request.razorpayPaymentId
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Verify Payment] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

