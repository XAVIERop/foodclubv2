// Razorpay Split Payment Edge Function
// Splits payment to cafe account after payment is captured
// Uses Razorpay Route API (Transfers)
// This is the FALLBACK mechanism - the primary mechanism is order-level transfers
// added in razorpay-create-order. This handles cases where:
// 1. Order was created before Route was enabled for the cafe
// 2. Order-level transfer was missed for some reason

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_ALLOWED_ORIGINS = ['https://mujfoodclub.in', 'http://localhost:8080', 'http://localhost:5173'];
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function getCorsHeaders(origin: string | null) {
  const allowlist = ALLOWED_ORIGINS.length > 0 ? ALLOWED_ORIGINS : DEFAULT_ALLOWED_ORIGINS;
  const resolvedOrigin = origin && allowlist.includes(origin) ? origin : allowlist[0];
  return {
    'Access-Control-Allow-Origin': resolvedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
}

interface SplitPaymentRequest {
  paymentId: string; // Razorpay payment ID
  orderId: string; // Our order ID
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('💰 [Razorpay Split Payment] Received request');

    const { paymentId, orderId }: SplitPaymentRequest = await req.json();

    if (!paymentId || !orderId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required fields: paymentId, orderId'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Razorpay credentials
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Razorpay credentials not configured'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: missing bearer token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: authData, error: authError } = await supabase.auth.getUser(jwt);
    const caller = authData?.user;
    if (authError || !caller) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get order details with cafe information
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        cafes!inner(
          id,
          name,
          razorpay_linked_account_id,
          razorpay_fund_account_id,
          razorpay_account_verified
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ [Razorpay Split Payment] Order not found:', orderError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('id, user_type, cafe_id')
      .eq('id', caller.id)
      .maybeSingle();

    const callerRole = callerProfile?.user_type || 'unknown';
    const isSuperAdmin = callerRole === 'super_admin';
    const isOwner = callerRole === 'cafe_owner' && callerProfile?.cafe_id === order.cafe_id;

    let isStaff = false;
    if (!isSuperAdmin && !isOwner) {
      const { data: staffRow } = await supabase
        .from('cafe_staff')
        .select('id')
        .eq('user_id', caller.id)
        .eq('cafe_id', order.cafe_id)
        .eq('is_active', true)
        .maybeSingle();
      isStaff = !!staffRow;
    }

    if (!isSuperAdmin && !isOwner && !isStaff) {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden: not authorized for this cafe' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if split was already applied (e.g., via order-level transfers)
    if (order.payment_split_applied) {
      console.log('ℹ️ [Razorpay Split Payment] Split already applied for this order, skipping');
      return new Response(
        JSON.stringify({
          success: true,
          already_applied: true,
          message: 'Split was already applied (likely via order-level transfer)'
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the Razorpay account to use for the transfer
    // Priority: linked_account_id (Route) > fund_account_id (Payouts)
    const razorpayAccountId = order.cafes?.razorpay_linked_account_id || order.cafes?.razorpay_fund_account_id;

    if (!razorpayAccountId || !order.cafes?.razorpay_account_verified) {
      console.log('⚠️ [Razorpay Split Payment] Cafe does not have Razorpay account, skipping split:', {
        cafeId: order.cafes?.id,
        cafeName: order.cafes?.name,
        hasLinkedAccount: !!order.cafes?.razorpay_linked_account_id,
        hasFundAccount: !!order.cafes?.razorpay_fund_account_id,
        isVerified: order.cafes?.razorpay_account_verified
      });
      
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Cafe does not have verified Razorpay account',
          skip_split: true,
          cafe_id: order.cafes?.id,
          cafe_name: order.cafes?.name
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate split amounts
    // Split Logic:
    // - Platform (Your Bank) gets: Commission + Delivery Charge
    // - Cafe Bank gets: Total Amount - Commission - Delivery Charge
    const totalAmount = parseFloat(order.total_amount || '0');
    const commissionAmount = parseFloat(order.commission_amount || '0');
    const deliveryCharge = parseFloat(order.delivery_charge || '0');
    
    const platformAmount = commissionAmount + deliveryCharge; // Goes to your bank (platform)
    const cafeAmount = totalAmount - platformAmount; // Goes to cafe bank

    // Ensure amounts are valid
    if (cafeAmount <= 0) {
      console.log('⚠️ [Razorpay Split Payment] Cafe amount is 0 or negative, skipping split');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Cafe amount is 0 or negative',
          skip_split: true
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Convert to paise (Razorpay requires integer in paise)
    const cafeAmountPaise = Math.round(cafeAmount * 100);

    console.log('💰 [Razorpay Split Payment] Calculating split:', {
      orderId,
      orderNumber: order.order_number,
      totalAmount,
      cafeAmount,
      platformAmount,
      cafeAmountPaise,
      accountId: razorpayAccountId,
      cafeName: order.cafes.name
    });

    // Create payment-level transfer (Route API)
    // POST /v1/payments/:paymentId/transfers
    const authString = btoa(`${keyId}:${keySecret}`);
    
    const transferResponse = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify({
        transfers: [
          {
            account: razorpayAccountId,
            amount: cafeAmountPaise,
            currency: 'INR',
            notes: {
              order_id: orderId,
              order_number: order.order_number,
              transfer_type: 'cafe_settlement',
              cafe_id: order.cafes.id,
              cafe_name: order.cafes.name
            },
            on_hold: 0
          }
        ]
      })
    });

    const transferData = await transferResponse.json();

    if (!transferResponse.ok || transferData.error) {
      console.error('❌ [Razorpay Split Payment] Transfer failed:', transferData);
      
      return new Response(
        JSON.stringify({
          success: false,
          error: `Transfer failed: ${transferData.error?.description || transferData.error?.message || 'Unknown error'}`,
          details: transferData.error
        }),
        { status: transferResponse.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get transfer ID from response
    const transferId = transferData.items?.[0]?.id || transferData.id;

    console.log('✅ [Razorpay Split Payment] Transfer created:', {
      transferId,
      amount: cafeAmount,
      cafe: order.cafes.name
    });

    // Update order with split information
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        payment_split_applied: true,
        cafe_payment_amount: cafeAmount,
        platform_payment_amount: platformAmount,
        razorpay_transfer_id: transferId
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('⚠️ [Razorpay Split Payment] Failed to update order:', updateError);
      // Don't fail the response, transfer was successful
    }

    return new Response(
      JSON.stringify({
        success: true,
        transfer_id: transferId,
        cafe_amount: cafeAmount,
        platform_amount: platformAmount,
        cafe_name: order.cafes.name
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Split Payment] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
