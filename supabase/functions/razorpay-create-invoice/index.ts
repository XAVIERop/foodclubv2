// Razorpay Create Invoice Edge Function
// Creates GST-compliant invoices for customer orders after payment
// Docs: https://razorpay.com/docs/api/invoices/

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

interface CreateInvoiceRequest {
  orderId: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('🧾 [Razorpay Invoice] Received request');

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      console.error('❌ [Razorpay Invoice] Missing credentials');
      return new Response(
        JSON.stringify({ success: false, error: 'Razorpay not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { orderId }: CreateInvoiceRequest = await req.json();

    if (!orderId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing orderId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

    // Fetch order with all details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        cafe:cafes(id, name, gstin, enable_gst, gst_rate, address, phone),
        user:profiles(id, full_name, email, phone),
        order_items(id, menu_item_id, quantity, unit_price, total_price, special_instructions,
          menu_item:menu_items(name, description, is_vegetarian)
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ [Razorpay Invoice] Order not found:', orderError);
      return new Response(
        JSON.stringify({ success: false, error: 'Order not found' }),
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

    // Build line items from order items
    const lineItems = (order.order_items || []).map((item: any) => {
      const itemName = item.menu_item?.name || 'Item';
      const unitPrice = Math.round((item.unit_price || 0) * 100); // Convert to paise
      const quantity = item.quantity || 1;

      const lineItem: any = {
        name: itemName,
        description: item.special_instructions || item.menu_item?.description || '',
        amount: unitPrice,
        currency: 'INR',
        quantity: quantity,
      };

      // Add HSN code and tax if GST is enabled for this cafe
      if (order.cafe?.enable_gst === true) {
        const gstRate = order.cafe?.gst_rate || 5;
        lineItem.hsn_code = '996331'; // HSN for restaurant services
        lineItem.tax_rate = gstRate * 100; // Razorpay expects tax rate in basis points (500 = 5%)
        lineItem.tax_inclusive = false; // GST is added on top
      }

      return lineItem;
    });

    // Add delivery charge as a line item if applicable
    const isDelivery = order.delivery_block && !['DINE_IN', 'TAKEAWAY'].includes(order.delivery_block);
    if (isDelivery) {
      const isOffCampus = order.delivery_block === 'OFF_CAMPUS' || 
                         (order.delivery_address && order.delivery_address.trim() !== '');
      const deliveryCharge = isOffCampus ? 25 : 10;
      
      lineItems.push({
        name: 'Delivery Charge',
        description: isOffCampus ? 'Off-campus delivery' : 'Campus delivery',
        amount: deliveryCharge * 100, // paise
        currency: 'INR',
        quantity: 1,
      });
    }

    // Build customer details
    const customerName = order.user?.full_name || order.customer_name || 'Customer';
    const customerEmail = order.user?.email || '';
    const customerPhone = order.user?.phone || order.phone_number || '';

    // Build invoice payload
    const invoicePayload: any = {
      type: 'invoice',
      description: `Food Club Order #${order.order_number}`,
      customer: {
        name: customerName,
        email: customerEmail || undefined,
        contact: customerPhone || undefined,
      },
      line_items: lineItems,
      sms_notify: 0, // Don't send SMS (we handle notifications ourselves)
      email_notify: customerEmail ? 1 : 0, // Send email if available
      currency: 'INR',
      receipt: order.order_number,
      notes: {
        order_id: order.id,
        order_number: order.order_number,
        cafe_name: order.cafe?.name || '',
        order_type: order.order_type || '',
        delivery_block: order.delivery_block || '',
      },
      // Mark as paid since we're creating invoice after successful payment
      status: 'paid',
    };

    // Add GST details if applicable
    if (order.cafe?.enable_gst === true) {
      invoicePayload.supply_state_code = '08'; // Rajasthan state code (where MUJ is)
      
      // Add seller GSTIN
      const platformGstin = Deno.env.get('PLATFORM_GSTIN') || '06ABIFP4220G1ZH';
      if (order.cafe?.gstin) {
        invoicePayload.notes.seller_gstin = order.cafe.gstin;
      } else {
        // Use platform GSTIN for unregistered cafes
        invoicePayload.notes.seller_gstin = platformGstin;
      }
    }

    // Add discount if applicable
    if (order.discount_amount && order.discount_amount > 0) {
      invoicePayload.notes.discount_amount = order.discount_amount;
    }

    console.log('🧾 [Razorpay Invoice] Creating invoice:', {
      orderNumber: order.order_number,
      lineItemCount: lineItems.length,
      customerEmail,
      hasGST: order.cafe?.enable_gst === true,
    });

    // Create invoice via Razorpay API
    const authString = btoa(`${keyId}:${keySecret}`);
    const response = await fetch('https://api.razorpay.com/v1/invoices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`,
      },
      body: JSON.stringify(invoicePayload),
    });

    const responseText = await response.text();
    let responseData: any;

    try {
      responseData = JSON.parse(responseText);
    } catch {
      console.error('❌ [Razorpay Invoice] Non-JSON response:', responseText.substring(0, 200));
      return new Response(
        JSON.stringify({ success: false, error: 'Razorpay returned invalid response' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!response.ok || responseData.error) {
      console.error('❌ [Razorpay Invoice] Failed:', responseData);
      const errorMsg = responseData.error?.description || responseData.error?.message || 'Invoice creation failed';
      return new Response(
        JSON.stringify({ success: false, error: errorMsg, details: responseData.error }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const invoiceId = responseData.id;
    const invoiceUrl = responseData.short_url;

    console.log('✅ [Razorpay Invoice] Created successfully:', {
      invoiceId,
      invoiceUrl,
      orderNumber: order.order_number,
    });

    // Store invoice reference in the order
    await supabase
      .from('orders')
      .update({
        razorpay_invoice_id: invoiceId,
        razorpay_invoice_url: invoiceUrl,
      })
      .eq('id', orderId);

    return new Response(
      JSON.stringify({
        success: true,
        invoice_id: invoiceId,
        invoice_url: invoiceUrl,
        order_number: order.order_number,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Invoice] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

