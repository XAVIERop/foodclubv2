// Razorpay Create Order Edge Function
// Securely creates a Razorpay order (key secret never exposed to frontend)
// Includes auto-settlement: splits payment between cafe and platform via Razorpay Route

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateOrderRequest {
  orderId: string; // Our order ID
  amount: number; // Amount in paise
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  metadata?: Record<string, any>;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('💳 [Razorpay Create Order] Received request');

    // Get Razorpay configuration from environment
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    const environment = Deno.env.get('RAZORPAY_ENV') || 'sandbox';

    // Validate configuration
    if (!keyId || !keySecret) {
      const missingVars = [];
      if (!keyId) missingVars.push('RAZORPAY_KEY_ID');
      if (!keySecret) missingVars.push('RAZORPAY_KEY_SECRET');
      
      console.error('❌ [Razorpay Create Order] Missing required configuration:', missingVars);
      return new Response(
        JSON.stringify({ 
          success: false,
          error: `Razorpay not configured. Missing: ${missingVars.join(', ')}` 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log('💳 [Razorpay Create Order] Configuration:', {
      keyId: keyId ? `${keyId.substring(0, 8)}...` : 'MISSING',
      keySecret: keySecret ? 'SET' : 'MISSING',
      environment
    });

    // Parse request body
    const request: CreateOrderRequest = await req.json();
    console.log('💳 [Razorpay Create Order] Request:', {
      orderId: request.orderId,
      amount: request.amount
    });

    // Validate request
    if (!request.orderId || !request.amount) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: orderId, amount' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Ensure amount is a positive integer in paise
    request.amount = Math.round(request.amount);
    if (request.amount <= 0) {
      return new Response(
        JSON.stringify({ success: false, error: `Invalid amount: ${request.amount}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // =========================================================
    // STEP 1: Fetch order data from DB (BEFORE creating Razorpay order)
    // We need cafe info to set up auto-settlement transfers
    // =========================================================
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select(`
        user_id, total_amount, commission_amount, delivery_charge, cafe_id,
        cafes!inner(
          id, name,
          razorpay_linked_account_id,
          razorpay_account_verified
        )
      `)
      .eq('id', request.orderId)
      .single();

    if (orderError) {
      console.error('⚠️ [Razorpay Create Order] Error fetching order (non-blocking):', orderError);
    } else {
      console.log('💳 [Razorpay Create Order] Order data fetched:', {
        cafeId: orderData?.cafes?.id,
        cafeName: orderData?.cafes?.name,
        hasLinkedAccount: !!orderData?.cafes?.razorpay_linked_account_id,
        isVerified: !!orderData?.cafes?.razorpay_account_verified,
        commission: orderData?.commission_amount,
        deliveryCharge: orderData?.delivery_charge
      });
    }

    // =========================================================
    // STEP 2: Build Razorpay order payload
    // =========================================================
    const orderIdShort = request.orderId.length > 8 
      ? request.orderId.substring(request.orderId.length - 8) 
      : request.orderId;
    const receipt = `ord_${orderIdShort}_${Date.now()}`.substring(0, 40);
    
    const orderPayload: any = {
      amount: Math.round(request.amount),
      currency: 'INR',
      receipt: receipt,
      notes: {}
    };
    
    // Add notes
    if (request.orderId) orderPayload.notes.orderId = request.orderId;
    if (request.customerName) orderPayload.notes.customerName = request.customerName;
    if (request.customerEmail) orderPayload.notes.customerEmail = request.customerEmail;
    if (request.customerPhone) orderPayload.notes.customerPhone = request.customerPhone;
    if (request.metadata) {
      Object.assign(orderPayload.notes, request.metadata);
    }
    
    // Override cafeName with the correct value from the database (frontend metadata can be stale)
    if (orderData?.cafes?.name) {
      orderPayload.notes.cafeName = orderData.cafes.name;
    }

    // =========================================================
    // STEP 3: Add auto-settlement transfer if cafe has linked account
    // When payment is captured, Razorpay auto-splits:
    //   - Cafe gets: total - commission - delivery charge
    //   - Platform keeps: commission + delivery charge
    // =========================================================
    let autoSettlementEnabled = false;
    let cafeAmountRupees = 0;
    let platformAmountRupees = 0;

    if (orderData?.cafes?.razorpay_linked_account_id && orderData?.cafes?.razorpay_account_verified) {
      const totalAmountPaise = Math.round(request.amount); // Already in paise
      const commissionPaise = Math.round((parseFloat(orderData.commission_amount || '0')) * 100);
      const deliveryChargePaise = Math.round((parseFloat(orderData.delivery_charge || '0')) * 100);
      
      const platformAmountPaise = commissionPaise + deliveryChargePaise;
      const cafeAmountPaise = totalAmountPaise - platformAmountPaise;

      cafeAmountRupees = cafeAmountPaise / 100;
      platformAmountRupees = platformAmountPaise / 100;

      if (cafeAmountPaise > 0) {
        orderPayload.transfers = [
          {
            account: orderData.cafes.razorpay_linked_account_id,
            amount: cafeAmountPaise,
            currency: 'INR',
            notes: {
              order_id: request.orderId,
              cafe_id: orderData.cafes.id,
              cafe_name: orderData.cafes.name,
              transfer_type: 'auto_settlement',
              commission: parseFloat(orderData.commission_amount || '0'),
              delivery_charge: parseFloat(orderData.delivery_charge || '0')
            },
            on_hold: 0 // Transfer immediately on capture
          }
        ];
        autoSettlementEnabled = true;

        console.log('💰 [Razorpay Create Order] Auto-settlement transfer added:', {
          cafeAccount: orderData.cafes.razorpay_linked_account_id,
          totalPaise: totalAmountPaise,
          cafeGetsPaise: cafeAmountPaise,
          platformKeepsPaise: platformAmountPaise,
          cafeName: orderData.cafes.name
        });
      } else {
        console.warn('⚠️ [Razorpay Create Order] Cafe amount is 0 or negative, skipping auto-settlement');
      }
    } else {
      console.log('ℹ️ [Razorpay Create Order] Auto-settlement not enabled:', {
        hasLinkedAccount: !!orderData?.cafes?.razorpay_linked_account_id,
        isVerified: !!orderData?.cafes?.razorpay_account_verified,
        cafeName: orderData?.cafes?.name || 'unknown'
      });
    }
    
    console.log('💳 [Razorpay Create Order] Final payload:', {
      amount: orderPayload.amount,
      currency: orderPayload.currency,
      receipt: orderPayload.receipt,
      hasTransfers: !!orderPayload.transfers,
      autoSettlement: autoSettlementEnabled
    });

    // =========================================================
    // STEP 4: Create order on Razorpay
    // =========================================================
    const authString = btoa(`${keyId}:${keySecret}`);
    const razorpayApiUrl = 'https://api.razorpay.com/v1/orders';

    const response = await fetch(razorpayApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify(orderPayload)
    });
    
    console.log('💳 [Razorpay Create Order] Response status:', response.status, response.statusText);

    // Parse response
    const responseText = await response.text();
    let responseData: any;
    
    try {
      responseData = JSON.parse(responseText);
    } catch (e) {
      console.error('❌ [Razorpay Create Order] Non-JSON response:', responseText.substring(0, 200));
      return new Response(
        JSON.stringify({
          success: false,
          error: `Razorpay API returned non-JSON response. Status: ${response.status}`,
          responsePreview: responseText.substring(0, 200)
        }),
        { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!response.ok || responseData.error) {
      console.error('❌ [Razorpay Create Order] Order creation failed:', responseData);
      
      let errorMessage = 'Failed to create Razorpay order';
      if (responseData.error) {
        if (responseData.error.description) errorMessage = responseData.error.description;
        else if (responseData.error.message) errorMessage = responseData.error.message;
        else if (typeof responseData.error === 'string') errorMessage = responseData.error;
      }
      
      // If Route transfer failed, retry WITHOUT transfers
      if (autoSettlementEnabled && (response.status === 400 || response.status === 422)) {
        console.warn('⚠️ [Razorpay Create Order] Transfer-included order failed, retrying without transfers...');
        delete orderPayload.transfers;
        autoSettlementEnabled = false;

        const retryResponse = await fetch(razorpayApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${authString}`
          },
          body: JSON.stringify(orderPayload)
        });

        const retryText = await retryResponse.text();
        try {
          responseData = JSON.parse(retryText);
          if (retryResponse.ok && responseData.id) {
            console.log('✅ [Razorpay Create Order] Retry without transfers succeeded');
            // Continue below with this responseData
          } else {
            return new Response(
              JSON.stringify({ success: false, error: errorMessage, details: responseData.error, full_response: responseData }),
              { status: retryResponse.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        } catch {
          return new Response(
            JSON.stringify({ success: false, error: errorMessage, full_response: retryText }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } else {
        return new Response(
          JSON.stringify({ success: false, error: errorMessage, code: responseData.error?.code, details: responseData.error, full_response: responseData }),
          { status: response.status || 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const razorpayOrderId = responseData.id;

    if (!razorpayOrderId) {
      console.error('❌ [Razorpay Create Order] No order ID in response:', responseData);
      return new Response(
        JSON.stringify({ success: false, error: 'Order ID not received from Razorpay' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // =========================================================
    // STEP 5: Save payment transaction record
    // =========================================================
    if (orderData) {
      const { data: existingTransaction } = await supabase
        .from('payment_transactions')
        .select('id')
        .eq('order_id', request.orderId)
        .eq('gateway', 'razorpay')
        .single();

      if (existingTransaction) {
        await supabase
          .from('payment_transactions')
          .update({
            gateway_order_id: razorpayOrderId,
            gateway_response: responseData,
            expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
          })
          .eq('id', existingTransaction.id);
        console.log('✅ [Razorpay Create Order] Payment transaction updated');
      } else {
        const { error: transactionError } = await supabase
          .from('payment_transactions')
          .insert({
            order_id: request.orderId,
            user_id: orderData.user_id,
            amount: request.amount / 100,
            currency: 'INR',
            payment_method: 'razorpay',
            gateway: 'razorpay',
            gateway_order_id: razorpayOrderId,
            status: 'pending',
            gateway_response: responseData,
            expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
          });

        if (transactionError) {
          console.error('⚠️ [Razorpay Create Order] Error creating transaction:', transactionError);
        } else {
          console.log('✅ [Razorpay Create Order] Payment transaction created');
        }
      }
    }

    // =========================================================
    // STEP 6: Pre-save split amounts if auto-settlement was enabled
    // =========================================================
    if (autoSettlementEnabled && cafeAmountRupees > 0) {
      const { error: splitUpdateError } = await supabase
        .from('orders')
        .update({
          cafe_payment_amount: cafeAmountRupees,
          platform_payment_amount: platformAmountRupees
        })
        .eq('id', request.orderId);

      if (splitUpdateError) {
        console.warn('⚠️ [Razorpay Create Order] Failed to pre-save split amounts:', splitUpdateError);
      } else {
        console.log('💰 [Razorpay Create Order] Split amounts pre-saved:', {
          cafeGets: cafeAmountRupees,
          platformGets: platformAmountRupees
        });
      }
    }

    console.log('✅ [Razorpay Create Order] Order created successfully:', {
      razorpayOrderId,
      orderId: request.orderId,
      autoSettlement: autoSettlementEnabled,
      cafeName: orderData?.cafes?.name
    });

    return new Response(
      JSON.stringify({
        success: true,
        razorpay_order_id: razorpayOrderId,
        amount: request.amount,
        currency: 'INR',
        auto_settlement: autoSettlementEnabled
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Create Order] Error:', error);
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
