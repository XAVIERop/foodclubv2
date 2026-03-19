// PhonePe Refund Edge Function
// Handles refund requests securely via PhonePe API
// Processes full or partial refunds for completed payments

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to create SHA-256 hash
async function sha256Hash(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

interface RefundRequest {
  transactionId: string; // Original PhonePe transaction ID
  merchantTransactionId: string; // Original merchant transaction ID
  amount: number; // Refund amount in paise
  refundReason?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('📱 [PhonePe Refund] Received refund request');

    // Get PhonePe configuration from environment
    const merchantId = Deno.env.get('PHONEPE_MERCHANT_ID');
    const saltKey = Deno.env.get('PHONEPE_SALT_KEY');
    const saltIndex = parseInt(Deno.env.get('PHONEPE_SALT_INDEX') || '1', 10);
    const apiKey = Deno.env.get('PHONEPE_API_KEY');
    const environment = Deno.env.get('PHONEPE_ENV') || 'sandbox';
    const webhookUrl = Deno.env.get('PHONEPE_WEBHOOK_URL') || '';

    // Validate configuration
    if (!merchantId || !saltKey || !apiKey) {
      console.error('❌ [PhonePe Refund] Missing required configuration');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'PhonePe not configured. Missing required environment variables.'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Set base URL based on environment
    const baseUrl = environment === 'production'
      ? 'https://api.phonepe.com/apis/pg-sandbox' // Update to production URL when ready
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox';

    // Parse request body
    const request: RefundRequest = await req.json();
    console.log('📱 [PhonePe Refund] Request:', {
      transactionId: request.transactionId,
      merchantTransactionId: request.merchantTransactionId,
      amount: request.amount
    });

    // Validate request
    if (!request.transactionId || !request.merchantTransactionId || !request.amount) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required fields: transactionId, merchantTransactionId, amount'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate refund amount
    if (request.amount <= 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Refund amount must be greater than 0'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client to verify transaction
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
      console.error('❌ [PhonePe Refund] Invalid auth token:', authError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Unauthorized: invalid token'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify original transaction exists and is successful
    const { data: originalTransaction, error: transactionError } = await supabase
      .from('payment_transactions')
      .select(`
        *,
        order_id,
        orders!inner(cafe_id)
      `)
      .eq('gateway_transaction_id', request.transactionId)
      .eq('gateway_order_id', request.merchantTransactionId)
      .single();

    if (transactionError || !originalTransaction) {
      console.error('❌ [PhonePe Refund] Original transaction not found:', transactionError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Original transaction not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orderCafeId = (originalTransaction as any)?.orders?.cafe_id as string | null;
    if (!orderCafeId) {
      console.error('❌ [PhonePe Refund] Missing cafe mapping for order:', originalTransaction.order_id);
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
      console.error('❌ [PhonePe Refund] Caller profile not found:', profileError);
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
      console.warn('⚠️ [PhonePe Refund] Unauthorized refund attempt', {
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

    // Check if transaction is eligible for refund
    if (originalTransaction.status !== 'success') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Only successful payments can be refunded'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if refund amount exceeds original amount
    const originalAmountPaise = Math.round(originalTransaction.amount * 100);
    if (request.amount > originalAmountPaise) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Refund amount cannot exceed original payment amount'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if already refunded
    const alreadyRefunded = originalTransaction.refund_amount > 0;
    const remainingAmount = originalAmountPaise - Math.round(originalTransaction.refund_amount * 100);
    
    if (alreadyRefunded && request.amount > remainingAmount) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Refund amount exceeds remaining refundable amount. Already refunded: ₹${originalTransaction.refund_amount.toFixed(2)}, Remaining: ₹${(remainingAmount / 100).toFixed(2)}`
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate unique refund transaction ID
    const refundTransactionId = `REFUND_${request.merchantTransactionId}_${Date.now()}`;

    // Prepare refund payload
    const payload = {
      merchantId: merchantId,
      merchantUserId: merchantId,
      originalTransactionId: request.transactionId,
      merchantTransactionId: refundTransactionId,
      amount: request.amount, // Amount in paise
      callbackUrl: webhookUrl
    };

    console.log('📱 [PhonePe Refund] Payload prepared:', {
      refundTransactionId,
      amount: request.amount,
      originalTransactionId: request.transactionId
    });

    // Convert payload to base64
    const payloadString = JSON.stringify(payload);
    const base64Payload = btoa(payloadString);

    // Generate X-VERIFY header
    const stringToHash = base64Payload + saltKey;
    const hash = await sha256Hash(stringToHash);
    const xVerify = `${hash}###${saltIndex}`;

    console.log('📱 [PhonePe Refund] Calling PhonePe API...');

    // Make API request to PhonePe
    const response = await fetch(`${baseUrl}/pg/v1/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-VERIFY': xVerify,
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        request: base64Payload
      })
    });

    const responseData = await response.json();
    console.log('📱 [PhonePe Refund] API Response:', {
      success: responseData.success,
      code: responseData.code,
      state: responseData.data?.state
    });

    if (!response.ok || responseData.success === false) {
      console.error('❌ [PhonePe Refund] Refund initiation failed:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: responseData.message || 'Failed to initiate refund',
          code: responseData.code
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract refund transaction ID from response
    const refundTransactionIdFromResponse = responseData.data?.merchantTransactionId || refundTransactionId;
    const refundState = responseData.data?.state;

    // Update original transaction with refund information
    const newRefundAmount = (originalTransaction.refund_amount || 0) + (request.amount / 100);
    const isFullRefund = newRefundAmount >= originalTransaction.amount;
    const refundStatus = isFullRefund ? 'refunded' : 'partially_refunded';

    const { error: updateError } = await supabase
      .from('payment_transactions')
      .update({
        refund_amount: newRefundAmount,
        refund_transaction_id: refundTransactionIdFromResponse,
        refund_reason: request.refundReason || 'Customer request',
        refunded_at: new Date().toISOString(),
        status: refundStatus,
        gateway_response: {
          ...originalTransaction.gateway_response,
          refund_response: responseData
        },
        updated_at: new Date().toISOString()
      })
      .eq('id', originalTransaction.id);

    if (updateError) {
      console.error('❌ [PhonePe Refund] Error updating transaction:', updateError);
      // Continue anyway - refund was initiated
    } else {
      console.log('✅ [PhonePe Refund] Payment transaction updated with refund info');
    }

    // Update order payment status if full refund
    if (isFullRefund && originalTransaction.order_id) {
      const { error: orderUpdateError } = await supabase
        .from('orders')
        .update({
          payment_status: 'refunded',
          updated_at: new Date().toISOString()
        })
        .eq('id', originalTransaction.order_id);

      if (orderUpdateError) {
        console.error('❌ [PhonePe Refund] Error updating order:', orderUpdateError);
      } else {
        console.log('✅ [PhonePe Refund] Order payment status updated to refunded');
      }
    }

    console.log('✅ [PhonePe Refund] Refund initiated successfully:', {
      refundTransactionId: refundTransactionIdFromResponse,
      amount: request.amount / 100,
      status: refundStatus
    });

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        transaction_id: refundTransactionIdFromResponse,
        refund_amount: request.amount / 100, // Convert from paise to rupees
        total_refunded: newRefundAmount,
        status: refundStatus,
        raw_response: responseData
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [PhonePe Refund] Error:', error);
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









