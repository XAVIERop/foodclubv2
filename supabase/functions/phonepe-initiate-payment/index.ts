// PhonePe Initiate Payment Edge Function
// Securely initiates payment with PhonePe API
// Handles signature generation server-side (salt key never exposed to frontend)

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

interface InitiatePaymentRequest {
  orderId: string;
  amount: number; // Amount in paise
  customerPhone: string;
  customerName?: string;
  customerEmail?: string;
  redirectUrl?: string;
  metadata?: Record<string, any>;
}

function normalizePhone(value: string | null | undefined): string {
  return (value || '').replace(/[^0-9]/g, '');
}

function phonesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = normalizePhone(a);
  const right = normalizePhone(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return left.slice(-10) === right.slice(-10);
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
    console.log('📱 [PhonePe Initiate] Received payment initiation request');

    // Get PhonePe configuration from environment
    const merchantId = Deno.env.get('PHONEPE_MERCHANT_ID');
    const saltKey = Deno.env.get('PHONEPE_SALT_KEY');
    const saltIndex = parseInt(Deno.env.get('PHONEPE_SALT_INDEX') || '1', 10);
    const apiKey = Deno.env.get('PHONEPE_API_KEY');
    const environment = Deno.env.get('PHONEPE_ENV') || 'sandbox';
    const defaultRedirectUrl = Deno.env.get('PHONEPE_REDIRECT_URL') || '';
    const webhookUrl = Deno.env.get('PHONEPE_WEBHOOK_URL') || '';

    // Validate configuration
    if (!merchantId || !saltKey || !apiKey) {
      console.error('❌ [PhonePe Initiate] Missing required configuration');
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
    const request: InitiatePaymentRequest = await req.json();
    console.log('📱 [PhonePe Initiate] Request:', {
      orderId: request.orderId,
      amount: request.amount,
      customerPhone: request.customerPhone
    });

    // Validate request
    if (!request.orderId || !request.amount || !request.customerPhone) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Missing required fields: orderId, amount, customerPhone' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client early so we can validate canonical order amount
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Authenticate caller (if JWT provided) and resolve role for authz checks.
    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    let callerId: string | null = null;
    let callerRole: string | null = null;
    if (jwt) {
      const { data: authData, error: authError } = await supabase.auth.getUser(jwt);
      if (authError) {
        console.warn('⚠️ [PhonePe Initiate] JWT present but invalid:', authError.message);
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

    // Get canonical order details and validate request amount against DB amount
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('user_id, total_amount, phone_number, created_at, status, payment_status')
      .eq('id', request.orderId)
      .single();

    if (orderError || !orderData) {
      console.error('❌ [PhonePe Initiate] Order not found:', orderError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authorization:
    // - Authenticated users can initiate only their own orders (or super_admin).
    // - Unauthenticated requests are allowed only for guest orders within a short freshness window
    //   and only when customerPhone matches order phone.
    const orderAgeMs = Date.now() - new Date(orderData.created_at).getTime();
    const isFreshGuestOrder = Number.isFinite(orderAgeMs) && orderAgeMs >= 0 && orderAgeMs <= 20 * 60 * 1000;
    const isOrderOwner = !!callerId && !!orderData.user_id && callerId === orderData.user_id;
    const isSuperAdmin = callerRole === 'super_admin';

    if (!callerId) {
      if (orderData.user_id) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Authentication required for this order'
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!isFreshGuestOrder || !phonesMatch(request.customerPhone, orderData.phone_number)) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Forbidden: invalid guest payment initiation request'
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else if (!isOrderOwner && !isSuperAdmin) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Forbidden: order ownership mismatch'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (orderData.payment_status === 'paid') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order is already paid'
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (orderData.status === 'cancelled') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Cannot initiate payment for cancelled order'
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Anti-abuse: prevent rapid duplicate payment initiations for same order.
    const { data: recentPendingTx } = await supabase
      .from('payment_transactions')
      .select('id, gateway_order_id, status, created_at')
      .eq('order_id', request.orderId)
      .eq('gateway', 'phonepe')
      .in('status', ['pending', 'processing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentPendingTx?.created_at) {
      const pendingAgeMs = Date.now() - new Date(recentPendingTx.created_at).getTime();
      if (Number.isFinite(pendingAgeMs) && pendingAgeMs >= 0 && pendingAgeMs <= 2 * 60 * 1000) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'A payment attempt is already in progress for this order. Please wait and retry.',
            code: 'PAYMENT_ATTEMPT_IN_PROGRESS'
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const canonicalAmountPaise = toPaise(orderData.total_amount);
    if (canonicalAmountPaise === null || canonicalAmountPaise <= 0) {
      console.error('❌ [PhonePe Initiate] Invalid canonical order amount:', orderData.total_amount);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid order amount'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (Math.round(request.amount) !== canonicalAmountPaise) {
      console.error('❌ [PhonePe Initiate] Amount mismatch', {
        requestedAmountPaise: Math.round(request.amount),
        canonicalAmountPaise
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Requested amount does not match canonical order amount'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate unique merchant transaction ID
    const merchantTransactionId = `TXN_${request.orderId}_${Date.now()}`;

    // Prepare payment payload
    const payload = {
      merchantId: merchantId,
      merchantTransactionId: merchantTransactionId,
      amount: canonicalAmountPaise, // Amount in paise (canonical from DB)
      merchantUserId: request.customerPhone,
      redirectUrl: request.redirectUrl || defaultRedirectUrl,
      redirectMode: 'REDIRECT',
      callbackUrl: webhookUrl,
      mobileNumber: request.customerPhone,
      paymentInstrument: {
        type: 'PAY_PAGE'
      },
      metadata: {
        orderId: request.orderId,
        customerName: request.customerName,
        customerEmail: request.customerEmail,
        ...request.metadata
      }
    };

    console.log('📱 [PhonePe Initiate] Payload prepared:', {
      merchantTransactionId,
      amount: canonicalAmountPaise,
      redirectUrl: payload.redirectUrl
    });

    // Convert payload to base64
    const payloadString = JSON.stringify(payload);
    const base64Payload = btoa(payloadString);

    // Generate X-VERIFY header
    const stringToHash = base64Payload + saltKey;
    const hash = await sha256Hash(stringToHash);
    const xVerify = `${hash}###${saltIndex}`;

    console.log('📱 [PhonePe Initiate] Calling PhonePe API...');

    // Make API request to PhonePe
    const response = await fetch(`${baseUrl}/pg/v1/pay`, {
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
    console.log('📱 [PhonePe Initiate] API Response:', {
      success: responseData.success,
      code: responseData.code,
      hasData: !!responseData.data
    });

    if (!response.ok || responseData.success === false) {
      console.error('❌ [PhonePe Initiate] Payment initiation failed:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: responseData.message || 'Failed to initiate payment',
          code: responseData.code
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract payment URL from response
    const paymentUrl = responseData.data?.instrumentResponse?.redirectInfo?.url;

    if (!paymentUrl) {
      console.error('❌ [PhonePe Initiate] No payment URL in response:', responseData);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment URL not received from PhonePe'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create payment transaction record
    if (orderData) {
      const { error: transactionError } = await supabase
        .from('payment_transactions')
        .insert({
          order_id: request.orderId,
          user_id: orderData.user_id,
          amount: canonicalAmountPaise / 100, // Convert from paise to rupees
          currency: 'INR',
          payment_method: 'phonepe',
          gateway: 'phonepe',
          gateway_order_id: merchantTransactionId,
          status: 'pending',
          gateway_response: responseData,
          expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 minutes
        });

      if (transactionError) {
        console.error('❌ [PhonePe Initiate] Error creating transaction record:', transactionError);
        // Continue anyway - payment can still proceed
      } else {
        console.log('✅ [PhonePe Initiate] Payment transaction record created');
      }
    }

    console.log('✅ [PhonePe Initiate] Payment initiated successfully:', {
      merchantTransactionId,
      paymentUrl: paymentUrl.substring(0, 50) + '...'
    });

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        payment_url: paymentUrl,
        transaction_id: merchantTransactionId,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [PhonePe Initiate] Error:', error);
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









