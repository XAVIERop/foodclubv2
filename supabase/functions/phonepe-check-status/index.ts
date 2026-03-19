// PhonePe Check Payment Status Edge Function
// Checks payment status from PhonePe API (fallback if webhook fails)
// Used to verify payment status when webhook is delayed or missed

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

interface CheckStatusRequest {
  merchantTransactionId: string;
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
    console.log('📱 [PhonePe Check Status] Received status check request');

    // Get PhonePe configuration from environment
    const merchantId = Deno.env.get('PHONEPE_MERCHANT_ID');
    const saltKey = Deno.env.get('PHONEPE_SALT_KEY');
    const saltIndex = parseInt(Deno.env.get('PHONEPE_SALT_INDEX') || '1', 10);
    const apiKey = Deno.env.get('PHONEPE_API_KEY');
    const environment = Deno.env.get('PHONEPE_ENV') || 'sandbox';

    // Validate configuration
    if (!merchantId || !saltKey || !apiKey) {
      console.error('❌ [PhonePe Check Status] Missing required configuration');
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
    const request: CheckStatusRequest = await req.json();
    console.log('📱 [PhonePe Check Status] Request:', {
      merchantTransactionId: request.merchantTransactionId
    });

    // Validate request
    if (!request.merchantTransactionId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required field: merchantTransactionId'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client and authorize caller before hitting gateway APIs.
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
        console.warn('⚠️ [PhonePe Check Status] JWT present but invalid:', authError.message);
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

    // Load canonical transaction and order first to enforce authorization.
    const { data: transaction, error: findError } = await supabase
      .from('payment_transactions')
      .select('id, order_id, amount, currency, status, gateway_transaction_id, created_at, updated_at')
      .eq('gateway_order_id', request.merchantTransactionId)
      .eq('gateway', 'phonepe')
      .single();

    if (findError || !transaction) {
      console.error('❌ [PhonePe Check Status] Payment transaction not found:', findError);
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
      .eq('id', transaction.order_id)
      .single();

    if (orderError || !orderData) {
      console.error('❌ [PhonePe Check Status] Order not found for transaction:', orderError);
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

    // Anti-abuse: return recent cached status to avoid status-check storms.
    const txFreshnessBase = transaction.updated_at || transaction.created_at;
    if (txFreshnessBase) {
      const txAgeMs = Date.now() - new Date(txFreshnessBase).getTime();
      if (Number.isFinite(txAgeMs) && txAgeMs >= 0 && txAgeMs <= 10 * 1000) {
        return new Response(
          JSON.stringify({
            success: true,
            status: transaction.status,
            transaction_id: transaction.gateway_transaction_id,
            cached: true
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Build status check path
    const path = `/pg/v1/status/${merchantId}/${request.merchantTransactionId}`;
    
    // Generate X-VERIFY header for status check
    const stringToHash = path + saltKey;
    const hash = await sha256Hash(stringToHash);
    const xVerify = `${hash}###${saltIndex}`;

    console.log('📱 [PhonePe Check Status] Calling PhonePe API...');

    // Make API request to PhonePe
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'X-VERIFY': xVerify,
        'X-MERCHANT-ID': merchantId,
        'Authorization': `Bearer ${apiKey}`
      }
    });

    const responseData = await response.json();
    console.log('📱 [PhonePe Check Status] API Response:', {
      success: responseData.success,
      code: responseData.code,
      state: responseData.data?.state
    });

    if (!response.ok || responseData.success === false) {
      console.error('❌ [PhonePe Check Status] Status check failed:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: responseData.message || 'Failed to check payment status',
          code: responseData.code
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract transaction details
    const transactionStatus = responseData.data?.state || 'UNKNOWN';
    const transactionId = responseData.data?.transactionId;
    const amount = responseData.data?.amount; // Amount in paise
    const responseCode = responseData.data?.responseCode;
    const responseMessage = responseData.data?.responseMessage;

    // Map PhonePe status to our payment status
    const statusMap: Record<string, 'success' | 'failed' | 'pending' | 'processing'> = {
      'PAYMENT_SUCCESS': 'success',
      'PAYMENT_ERROR': 'failed',
      'PAYMENT_PENDING': 'pending',
      'PAYMENT_AUTHORIZED': 'processing',
      'COMPLETED': 'success',
      'FAILED': 'failed',
      'PENDING': 'pending',
      'AUTHORIZED': 'processing'
    };

    const paymentStatus = statusMap[transactionStatus] || 'pending';
    const isSuccess = paymentStatus === 'success';

    console.log('✅ [PhonePe Check Status] Payment status retrieved:', {
      merchantTransactionId: request.merchantTransactionId,
      status: paymentStatus,
      transactionId
    });

    const paidAmountPaise = typeof amount === 'number' ? amount : Number.parseInt(String(amount), 10);
    const transactionAmountPaise = toPaise(transaction.amount);
    const orderAmountPaise = toPaise(orderData.total_amount);
    const responseCurrency = String(responseData.data?.currency || 'INR').toUpperCase();
    const transactionCurrency = String(transaction.currency || '').toUpperCase();

    if (!Number.isFinite(paidAmountPaise) || transactionAmountPaise === null || orderAmountPaise === null) {
      console.error('❌ [PhonePe Check Status] Invalid amount data', {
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

    if (responseCurrency !== 'INR' || transactionCurrency !== 'INR') {
      console.error('❌ [PhonePe Check Status] Currency mismatch', {
        responseCurrency,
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
      console.error('❌ [PhonePe Check Status] Amount mismatch', {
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

    // Update transaction if status changed
    if (transaction.status !== paymentStatus) {
      const { error: updateError } = await supabase
        .from('payment_transactions')
        .update({
          status: paymentStatus,
          gateway_transaction_id: transactionId,
          gateway_response: responseData,
          paid_at: isSuccess ? new Date().toISOString() : null,
          failure_reason: !isSuccess ? responseMessage : null,
          failure_code: !isSuccess ? responseCode : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction.id);

      if (updateError) {
        console.error('❌ [PhonePe Check Status] Error updating transaction:', updateError);
      } else {
        console.log('✅ [PhonePe Check Status] Payment transaction updated');

        // Update order payment status if payment successful
        if (isSuccess && transaction.order_id) {
          const { error: orderUpdateError } = await supabase
            .from('orders')
            .update({
              payment_status: 'paid',
              payment_method: 'phonepe',
              updated_at: new Date().toISOString()
            })
            .eq('id', transaction.order_id);

          if (orderUpdateError) {
            console.error('❌ [PhonePe Check Status] Error updating order:', orderUpdateError);
          } else {
            console.log('✅ [PhonePe Check Status] Order payment status updated to paid');
          }
        }
      }
    }

    // Return status response
    return new Response(
      JSON.stringify({
        success: true,
        status: paymentStatus,
        transaction_id: transactionId,
        amount: amount ? amount / 100 : undefined, // Convert from paise to rupees
        response_code: responseCode,
        response_message: responseMessage,
        raw_response: responseData
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [PhonePe Check Status] Error:', error);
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









