// Razorpay Check Status Edge Function
// Checks payment status from Razorpay API

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CheckStatusRequest {
  razorpayPaymentId: string;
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

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('💳 [Razorpay Check Status] Received request');

    // Get Razorpay configuration from environment
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    // Validate configuration
    if (!keyId || !keySecret) {
      console.error('❌ [Razorpay Check Status] Missing required configuration');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Razorpay not configured. Missing required environment variables.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const request: CheckStatusRequest = await req.json();
    console.log('💳 [Razorpay Check Status] Request:', {
      razorpayPaymentId: request.razorpayPaymentId
    });

    // Validate request
    if (!request.razorpayPaymentId) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Missing required field: razorpayPaymentId' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client and authorize caller before gateway lookup.
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    let callerId: string | null = null;
    let callerRole: string | null = null;
    if (jwt) {
      const { data: authData, error: authError } = await supabase.auth.getUser(jwt);
      if (authError) {
        console.warn('⚠️ [Razorpay Check Status] JWT present but invalid:', authError.message);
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

    const { data: transactionData, error: txError } = await supabase
      .from('payment_transactions')
      .select('id, order_id, amount, currency, gateway_order_id, status, gateway_transaction_id, created_at, updated_at')
      .eq('gateway_transaction_id', request.razorpayPaymentId)
      .eq('gateway', 'razorpay')
      .single();

    if (txError || !transactionData) {
      console.error('❌ [Razorpay Check Status] Payment transaction not found:', txError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment transaction not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('id, user_id, total_amount, created_at')
      .eq('id', transactionData.order_id)
      .single();

    if (orderError || !orderData) {
      console.error('❌ [Razorpay Check Status] Order lookup failed:', orderError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order not found for payment transaction'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isSuperAdmin = callerRole === 'super_admin';
    const isOwner = !!callerId && !!orderData.user_id && callerId === orderData.user_id;
    if (!callerId) {
      const allowGuestStatusCheck = !orderData.user_id && isFreshWindow(orderData.created_at, 20 * 60 * 1000);
      if (!allowGuestStatusCheck) {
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

    // Anti-abuse: return recent cached status to avoid rapid repeated checks.
    const txFreshnessBase = transactionData.updated_at || transactionData.created_at;
    if (txFreshnessBase) {
      const txAgeMs = Date.now() - new Date(txFreshnessBase).getTime();
      if (Number.isFinite(txAgeMs) && txAgeMs >= 0 && txAgeMs <= 10 * 1000) {
        return new Response(
          JSON.stringify({
            success: true,
            transaction_id: transactionData.id,
            status: transactionData.status,
            payment_id: transactionData.gateway_transaction_id || request.razorpayPaymentId,
            cached: true
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Create Basic Auth header
    const authString = btoa(`${keyId}:${keySecret}`);

    // Fetch payment details from Razorpay
    const response = await fetch(`https://api.razorpay.com/v1/payments/${request.razorpayPaymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${authString}`
      }
    });

    const responseData = await response.json();
    console.log('💳 [Razorpay Check Status] API Response:', {
      success: !responseData.error,
      status: responseData.status
    });

    if (!response.ok || responseData.error) {
      console.error('❌ [Razorpay Check Status] Status check failed:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: responseData.error?.description || 'Failed to check payment status',
          code: responseData.error?.code
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Map Razorpay status to our payment status
    const statusMap: Record<string, 'success' | 'failed' | 'pending' | 'processing'> = {
      'authorized': 'processing',
      'captured': 'success',
      'refunded': 'refunded',
      'failed': 'failed',
      'pending': 'pending'
    };

    const paymentStatus = statusMap[responseData.status] || 'pending';

    if (transactionData) {
      // Ensure returned Razorpay payment belongs to the same Razorpay order we created.
      if (transactionData.gateway_order_id && responseData.order_id !== transactionData.gateway_order_id) {
        console.error('❌ [Razorpay Check Status] Razorpay order mismatch', {
          expected: transactionData.gateway_order_id,
          actual: responseData.order_id
        });
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Payment does not belong to expected Razorpay order'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const paidAmountPaise = typeof responseData.amount === 'number'
        ? responseData.amount
        : Number.parseInt(String(responseData.amount), 10);
      const transactionAmountPaise = toPaise(transactionData.amount);
      const orderAmountPaise = toPaise(orderData.total_amount);
      const paymentCurrency = String(responseData.currency || '').toUpperCase();
      const transactionCurrency = String(transactionData.currency || '').toUpperCase();

      if (!Number.isFinite(paidAmountPaise) || transactionAmountPaise === null || orderAmountPaise === null) {
        console.error('❌ [Razorpay Check Status] Invalid amount data', {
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
        console.error('❌ [Razorpay Check Status] Currency mismatch', {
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
        console.error('❌ [Razorpay Check Status] Amount mismatch', {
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

      // Update transaction status
      await supabase
        .from('payment_transactions')
        .update({
          status: paymentStatus,
          gateway_response: responseData,
          ...(paymentStatus === 'success' && { paid_at: new Date().toISOString() })
        })
        .eq('id', transactionData.id);

      // Update order payment status if payment is successful
      if (paymentStatus === 'success') {
        await supabase
          .from('orders')
          .update({
            payment_status: 'paid',
            payment_method: 'razorpay'
          })
          .eq('id', transactionData.order_id);
      }
    }

    console.log('✅ [Razorpay Check Status] Status retrieved:', {
      razorpayPaymentId: request.razorpayPaymentId,
      status: paymentStatus
    });

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        transaction_id: transactionData?.id,
        status: paymentStatus,
        payment_id: request.razorpayPaymentId,
        raw_response: responseData
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Check Status] Error:', error);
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


