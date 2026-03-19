// Razorpay Refund Edge Function
// Handles refunds securely

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RefundRequest {
  paymentId: string; // Razorpay payment ID
  amount?: number; // Amount in paise (optional, for partial refund)
  refundReason?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('💳 [Razorpay Refund] Received request');

    // Get Razorpay configuration from environment
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    // Validate configuration
    if (!keyId || !keySecret) {
      console.error('❌ [Razorpay Refund] Missing required configuration');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Razorpay not configured. Missing required environment variables.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const request: RefundRequest = await req.json();
    console.log('💳 [Razorpay Refund] Request:', {
      paymentId: request.paymentId,
      amount: request.amount
    });

    // Validate request
    if (!request.paymentId) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Missing required field: paymentId' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Require authenticated caller
    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Unauthorized: missing bearer token'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: authData, error: authError } = await supabase.auth.getUser(jwt);
    const caller = authData?.user;
    if (authError || !caller) {
      console.error('❌ [Razorpay Refund] Invalid auth token:', authError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Unauthorized: invalid token'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get payment transaction to validate
    const { data: transactionData, error: transactionError } = await supabase
      .from('payment_transactions')
      .select(`
        id,
        order_id,
        amount,
        refund_amount,
        gateway_transaction_id,
        orders!inner(cafe_id)
      `)
      .eq('gateway_transaction_id', request.paymentId)
      .eq('gateway', 'razorpay')
      .single();

    if (transactionError || !transactionData) {
      console.error('❌ [Razorpay Refund] Transaction not found:', transactionError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment transaction not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orderCafeId = (transactionData as any)?.orders?.cafe_id as string | null;
    if (!orderCafeId) {
      console.error('❌ [Razorpay Refund] Missing cafe mapping for order:', transactionData.order_id);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Unable to resolve order ownership for authorization'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authorize caller: super_admin OR cafe owner/staff of this cafe
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, user_type, cafe_id')
      .eq('id', caller.id)
      .single();

    if (profileError || !profile) {
      console.error('❌ [Razorpay Refund] Caller profile not found:', profileError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Forbidden: profile not found'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let isAuthorized = false;
    if (profile.user_type === 'super_admin') {
      isAuthorized = true;
    } else if (profile.user_type === 'cafe_owner' && profile.cafe_id === orderCafeId) {
      isAuthorized = true;
    } else {
      const { data: staffRow } = await supabase
        .from('cafe_staff')
        .select('id')
        .eq('user_id', caller.id)
        .eq('cafe_id', orderCafeId)
        .eq('is_active', true)
        .maybeSingle();
      isAuthorized = !!staffRow;
    }

    if (!isAuthorized) {
      console.warn('⚠️ [Razorpay Refund] Unauthorized refund attempt', {
        callerId: caller.id,
        callerType: profile.user_type,
        orderCafeId
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Forbidden: insufficient permissions for refund'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate refund amount
    const refundAmountPaise = request.amount || (transactionData.amount * 100); // Convert to paise
    const maxRefundAmount = (transactionData.amount * 100) - ((transactionData.refund_amount || 0) * 100);

    if (refundAmountPaise > maxRefundAmount) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Refund amount exceeds available amount. Max: ₹${maxRefundAmount / 100}`
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prepare refund payload
    const refundPayload: any = {
      amount: refundAmountPaise
    };

    if (request.refundReason) {
      refundPayload.notes = {
        reason: request.refundReason
      };
    }

    // Create Basic Auth header
    const authString = btoa(`${keyId}:${keySecret}`);

    console.log('💳 [Razorpay Refund] Creating refund with Razorpay API...');

    // Make API request to Razorpay
    const response = await fetch(`https://api.razorpay.com/v1/payments/${request.paymentId}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify(refundPayload)
    });

    const responseData = await response.json();
    console.log('💳 [Razorpay Refund] API Response:', {
      success: !responseData.error,
      hasId: !!responseData.id
    });

    if (!response.ok || responseData.error) {
      console.error('❌ [Razorpay Refund] Refund failed:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: responseData.error?.description || 'Failed to process refund',
          code: responseData.error?.code
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const refundId = responseData.id;
    const refundAmount = responseData.amount / 100; // Convert from paise to rupees

    // Update payment transaction
    const newRefundAmount = (transactionData.refund_amount || 0) + refundAmount;
    const isFullyRefunded = newRefundAmount >= transactionData.amount;

    const { error: updateError } = await supabase
      .from('payment_transactions')
      .update({
        refund_amount: newRefundAmount,
        refund_transaction_id: refundId,
        refunded_at: new Date().toISOString(),
        status: isFullyRefunded ? 'refunded' : 'partially_refunded',
        refund_reason: request.refundReason || null,
        gateway_response: responseData
      })
      .eq('id', transactionData.id);

    if (updateError) {
      console.error('❌ [Razorpay Refund] Error updating transaction:', updateError);
      // Continue anyway - refund is processed
    }

    // Update order payment status if fully refunded
    if (isFullyRefunded) {
      await supabase
        .from('orders')
        .update({
          payment_status: 'refunded'
        })
        .eq('id', transactionData.order_id);
    }

    console.log('✅ [Razorpay Refund] Refund processed successfully:', {
      refundId,
      refundAmount
    });

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        refund_id: refundId,
        amount: refundAmount,
        transaction_id: transactionData.id
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Refund] Error:', error);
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


