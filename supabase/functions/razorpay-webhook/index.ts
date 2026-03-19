// Razorpay Webhook Edge Function
// Handles webhook events from Razorpay

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
};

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
    console.log('💳 [Razorpay Webhook] Received webhook');

    // Get Razorpay webhook secret from environment
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');

    // Validate configuration
    if (!webhookSecret) {
      console.error('❌ [Razorpay Webhook] Missing webhook secret');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Webhook secret not configured' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get signature from headers
    const signature = req.headers.get('x-razorpay-signature');
    if (!signature) {
      console.error('❌ [Razorpay Webhook] Missing signature header');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Missing signature' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get raw body for signature verification
    const rawBody = await req.text();
    const body = JSON.parse(rawBody);

    // Verify webhook signature
    // Razorpay webhook signature: HMAC SHA256(raw_body, webhook_secret)
    const generatedSignature = await hmacSha256(rawBody, webhookSecret);

    const isValid = generatedSignature === signature;

    console.log('💳 [Razorpay Webhook] Signature verification:', {
      isValid,
      event: body.event
    });

    if (!isValid) {
      console.error('❌ [Razorpay Webhook] Invalid signature');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid webhook signature'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const event = body.event;
    const payload = body.payload;

    console.log('💳 [Razorpay Webhook] Processing event:', event);

    // Handle different webhook events
    switch (event) {
      case 'payment.authorized':
      case 'payment.captured':
        // Payment successful
        const paymentId = payload.payment?.entity?.id;
        const orderId = payload.payment?.entity?.order_id;
        const amount = payload.payment?.entity?.amount / 100; // Convert from paise to rupees

        if (paymentId && orderId) {
          // Find transaction by Razorpay order ID
          const { data: transactionData } = await supabase
            .from('payment_transactions')
            .select('id, order_id')
            .eq('gateway_order_id', orderId)
            .eq('gateway', 'razorpay')
            .single();

          if (transactionData) {
            // Update payment transaction
            await supabase
              .from('payment_transactions')
              .update({
                gateway_transaction_id: paymentId,
                status: 'success',
                paid_at: new Date().toISOString(),
                gateway_response: payload
              })
              .eq('id', transactionData.id);

            // Check if order-level transfer was already set up
            // (from razorpay-create-order with Route transfers)
            const { data: orderCheck } = await supabase
              .from('orders')
              .select('cafe_payment_amount, platform_payment_amount')
              .eq('id', transactionData.order_id)
              .single();

            const orderUpdateData: any = {
              payment_status: 'paid',
              payment_method: 'razorpay'
            };

            // If order-level transfers were configured (cafe_payment_amount already set),
            // mark split as applied since Razorpay will auto-execute them on capture
            if (orderCheck?.cafe_payment_amount && orderCheck.cafe_payment_amount > 0) {
              orderUpdateData.payment_split_applied = true;
              console.log('💰 [Razorpay Webhook] Order-level transfer detected, marking split as applied');
            }

            // Update order payment status
            await supabase
              .from('orders')
              .update(orderUpdateData)
              .eq('id', transactionData.order_id);

            console.log('✅ [Razorpay Webhook] Payment updated:', paymentId);

            // Trigger split payment to cafe as FALLBACK
            // Only if order-level transfer was NOT already set up
            if (event === 'payment.captured' && !orderCheck?.cafe_payment_amount) {
              try {
                console.log('💰 [Razorpay Webhook] Triggering split payment for order:', transactionData.order_id);
                
                // Call split payment function (fire and forget)
                const splitResponse = await fetch(
                  `${supabaseUrl}/functions/v1/razorpay-split-payment`,
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${supabaseServiceKey}`
                    },
                    body: JSON.stringify({
                      paymentId: paymentId,
                      orderId: transactionData.order_id
                    })
                  }
                );

                if (splitResponse.ok) {
                  const splitData = await splitResponse.json();
                  if (splitData.success) {
                    console.log('✅ [Razorpay Webhook] Split payment successful:', splitData);
                  } else if (splitData.skip_split) {
                    console.log('⚠️ [Razorpay Webhook] Split payment skipped:', splitData.error);
                  } else {
                    console.error('❌ [Razorpay Webhook] Split payment failed:', splitData);
                  }
                } else {
                  console.error('❌ [Razorpay Webhook] Split payment request failed:', splitResponse.status);
                }
              } catch (splitError) {
                // Don't fail the webhook if split payment fails
                console.error('⚠️ [Razorpay Webhook] Split payment error (non-blocking):', splitError);
              }
            }
          }
        }
        break;

      case 'payment.failed':
        // Payment failed
        const failedPaymentId = payload.payment?.entity?.id;
        const failedOrderId = payload.payment?.entity?.order_id;
        const failureReason = payload.payment?.entity?.error_description || 'Payment failed';

        if (failedPaymentId && failedOrderId) {
          const { data: transactionData } = await supabase
            .from('payment_transactions')
            .select('id, order_id')
            .eq('gateway_order_id', failedOrderId)
            .eq('gateway', 'razorpay')
            .single();

          if (transactionData) {
            // Update payment transaction
            await supabase
              .from('payment_transactions')
              .update({
                gateway_transaction_id: failedPaymentId,
                status: 'failed',
                failure_reason: failureReason,
                gateway_response: payload
              })
              .eq('id', transactionData.id);

            // Update order payment status
            await supabase
              .from('orders')
              .update({
                payment_status: 'failed'
              })
              .eq('id', transactionData.order_id);

            console.log('❌ [Razorpay Webhook] Payment failed:', failedPaymentId);
          }
        }
        break;

      case 'refund.created':
      case 'refund.processed':
        // Refund processed
        const refundId = payload.refund?.entity?.id;
        const refundPaymentId = payload.refund?.entity?.payment_id;
        const refundAmount = payload.refund?.entity?.amount / 100; // Convert from paise to rupees

        if (refundId && refundPaymentId) {
          // Find transaction by payment ID
          const { data: transactionData } = await supabase
            .from('payment_transactions')
            .select('id, refund_amount')
            .eq('gateway_transaction_id', refundPaymentId)
            .eq('gateway', 'razorpay')
            .single();

          if (transactionData) {
            const newRefundAmount = (transactionData.refund_amount || 0) + refundAmount;

            // Update payment transaction
            await supabase
              .from('payment_transactions')
              .update({
                refund_amount: newRefundAmount,
                refund_transaction_id: refundId,
                refunded_at: new Date().toISOString(),
                status: newRefundAmount >= transactionData.amount ? 'refunded' : 'partially_refunded',
                gateway_response: payload
              })
              .eq('id', transactionData.id);

            console.log('✅ [Razorpay Webhook] Refund processed:', refundId);
          }
        }
        break;

      default:
        console.log('ℹ️ [Razorpay Webhook] Unhandled event:', event);
    }

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Webhook processed'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Webhook] Error:', error);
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

