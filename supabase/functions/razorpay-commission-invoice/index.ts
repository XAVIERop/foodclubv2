// Razorpay Commission Invoice Edge Function
// Creates commission invoices for cafe partners (monthly/weekly billing)
// Sends payment link so cafes can pay their commission to Plattr Technologies LLP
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

interface CommissionInvoiceRequest {
  cafeId: string;
  startDate: string; // ISO date string (e.g., '2026-02-01')
  endDate: string;   // ISO date string (e.g., '2026-02-28')
  commissionRate?: number; // Override commission rate (percentage), default from cafe settings
  notes?: string; // Additional notes for the invoice
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('🧾 [Commission Invoice] Received request');

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      return new Response(
        JSON.stringify({ success: false, error: 'Razorpay not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const request: CommissionInvoiceRequest = await req.json();

    if (!request.cafeId || !request.startDate || !request.endDate) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: cafeId, startDate, endDate' }),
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

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('id, user_type, cafe_id')
      .eq('id', caller.id)
      .maybeSingle();

    const callerRole = callerProfile?.user_type || 'unknown';
    const isSuperAdmin = callerRole === 'super_admin';
    const isOwner = callerRole === 'cafe_owner' && callerProfile?.cafe_id === request.cafeId;

    let isStaff = false;
    if (!isSuperAdmin && !isOwner) {
      const { data: staffRow } = await supabase
        .from('cafe_staff')
        .select('id')
        .eq('user_id', caller.id)
        .eq('cafe_id', request.cafeId)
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

    // Fetch cafe details
    const { data: cafe, error: cafeError } = await supabase
      .from('cafes')
      .select('id, name, owner_name, owner_email, owner_phone, gstin, location_scope')
      .eq('id', request.cafeId)
      .single();

    if (cafeError || !cafe) {
      console.error('❌ [Commission Invoice] Cafe not found:', cafeError);
      return new Response(
        JSON.stringify({ success: false, error: 'Cafe not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get cafe owner's profile for contact info
    const { data: ownerProfile } = await supabase
      .from('profiles')
      .select('full_name, email, phone')
      .eq('cafe_id', request.cafeId)
      .eq('user_type', 'cafe_owner')
      .single();

    // Fetch completed delivery orders for the period (commission only on delivery orders, exclude manual)
    const { data: allOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, original_total_amount, discount_amount, points_redeemed, commission_amount, delivery_charge, created_at, payment_method, order_type, delivery_block')
      .eq('cafe_id', request.cafeId)
      .eq('status', 'completed')
      .eq('order_type', 'delivery')
      .gte('created_at', request.startDate)
      .lte('created_at', request.endDate + 'T23:59:59.999Z');

    // Filter out manual orders (MO- prefix) — manual orders are cafe's internal business
    const orders = (allOrders || []).filter((o: any) => !o.order_number?.startsWith('MO-'));

    if (ordersError) {
      console.error('❌ [Commission Invoice] Error fetching orders:', ordersError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to fetch orders' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!orders || orders.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'No completed orders found for the specified period' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate totals
    // Commission is 10% for off-campus cafes, can be overridden from UI
    const commissionRate = request.commissionRate || 10;
    let totalRevenue = 0;
    let totalCommission = 0;
    let totalDeliveryCharges = 0;
    let onlinePaymentCount = 0;
    let codPaymentCount = 0;

    const orderSummary = orders.map((order: any) => {
      // Item total = original amount - discount
      const originalAmount = order.original_total_amount || order.total_amount || 0;
      const discount = order.discount_amount || 0;
      const pointsRedeemed = order.points_redeemed || 0;
      const itemTotal = originalAmount - discount;
      const deliveryCharge = order.delivery_charge || 0;
      
      // Commission = rate% of (item total - points redeemed)
      // Use stored commission_amount if available, otherwise calculate
      const commissionBase = Math.max(0, itemTotal - pointsRedeemed);
      const commission = order.commission_amount || Math.round(commissionBase * commissionRate / 100 * 100) / 100;
      
      totalRevenue += itemTotal;
      totalCommission += commission;
      totalDeliveryCharges += deliveryCharge;

      if (order.payment_method === 'razorpay' || order.payment_method === 'phonepe') {
        onlinePaymentCount++;
      } else {
        codPaymentCount++;
      }

      const orderDate = new Date(order.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      return { order_number: order.order_number, orderDate, itemTotal, commission, pointsRedeemed, deliveryCharge };
    });

    // Round totals to 2 decimal places
    totalCommission = Math.round(totalCommission * 100) / 100;
    totalDeliveryCharges = Math.round(totalDeliveryCharges * 100) / 100;

    // MODEL A: Technology Platform
    // Commission invoice to cafe: ONLY commission + 18% GST on commission
    // Delivery charges are Food Club's B2C revenue (collected from customers, not invoiced to cafe)
    const commissionGST = Math.round(totalCommission * 0.18 * 100) / 100;
    const totalPayable = Math.round((totalCommission + commissionGST) * 100) / 100;

    // Format date range for display
    const startFormatted = new Date(request.startDate).toLocaleDateString('en-IN', { 
      day: '2-digit', month: 'short', year: 'numeric' 
    });
    const endFormatted = new Date(request.endDate).toLocaleDateString('en-IN', { 
      day: '2-digit', month: 'short', year: 'numeric' 
    });

    // Build invoice line items — one per order for full transparency
    // Razorpay does NOT support tax_rate or tax_amount — GST added as separate line item
    const lineItems: any[] = orderSummary.map((os: any) => {
      const discountNote = os.pointsRedeemed > 0 ? ` − ₹${os.pointsRedeemed.toFixed(2)} points` : '';
      const commissionBase = Math.max(0, os.itemTotal - os.pointsRedeemed);
      return {
        name: `Order #${os.order_number} (${os.orderDate})`,
        description: `Food: ₹${os.itemTotal.toFixed(2)}${discountNote} = ₹${commissionBase.toFixed(2)} × ${commissionRate}%`,
        amount: Math.round(os.commission * 100), // paise
        currency: 'INR',
        quantity: 1,
      };
    });

    // Add GST as final line item (18% on total commission)
    if (commissionGST > 0) {
      lineItems.push({
        name: `GST @ 18% (CGST 9% + SGST 9%)`,
        description: `Tax on total commission: ₹${totalCommission.toFixed(2)} × 18% | HSN: 998319 | GSTIN: 06ABIFP4220G1ZH`,
        amount: Math.round(commissionGST * 100), // paise
        currency: 'INR',
        quantity: 1,
      });
    }

    // Customer = cafe owner
    const ownerName = ownerProfile?.full_name || cafe.owner_name || cafe.name;
    const ownerEmail = ownerProfile?.email || cafe.owner_email || '';
    const ownerPhone = ownerProfile?.phone || cafe.owner_phone || '';

    // Build invoice payload
    const invoicePayload: any = {
      type: 'invoice',
      description: `Food Club Commission Invoice - ${cafe.name} (${startFormatted} to ${endFormatted})`,
      customer: {
        name: ownerName,
        email: ownerEmail || undefined,
        contact: ownerPhone || undefined,
      },
      line_items: lineItems,
      sms_notify: ownerPhone ? 1 : 0,
      email_notify: ownerEmail ? 1 : 0,
      currency: 'INR',
      receipt: `COMM-${cafe.name.substring(0, 3).toUpperCase()}-${request.startDate.replace(/-/g, '')}-${Date.now().toString(36)}`,
      expire_by: Math.floor(Date.now() / 1000) + (15 * 24 * 60 * 60), // 15 days to pay
      notes: {
        cafe_id: cafe.id,
        cafe_name: cafe.name,
        period_start: request.startDate,
        period_end: request.endDate,
        total_orders: orders.length,
        total_revenue: totalRevenue.toFixed(2),
        commission_rate: `${commissionRate}%`,
        total_commission: totalCommission.toFixed(2),
        gst_on_commission: commissionGST.toFixed(2),
        online_orders: onlinePaymentCount,
        cod_orders: codPaymentCount,
        invoice_type: 'commission',
        business_model: 'technology_platform',
      },
      supply_state_code: '08', // Rajasthan
    };

    if (request.notes) {
      invoicePayload.notes.additional_notes = request.notes;
    }

    console.log('🧾 [Commission Invoice] Creating invoice (Model A):', {
      cafe: cafe.name,
      period: `${startFormatted} - ${endFormatted}`,
      orders: orders.length,
      totalRevenue: totalRevenue.toFixed(2),
      totalCommission: totalCommission.toFixed(2),
      commissionGST: commissionGST.toFixed(2),
      totalPayable: totalPayable.toFixed(2),
      deliveryChargesB2C: totalDeliveryCharges.toFixed(2), // tracked but not invoiced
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
      console.error('❌ [Commission Invoice] Non-JSON response:', responseText.substring(0, 200));
      return new Response(
        JSON.stringify({ success: false, error: 'Razorpay returned invalid response' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!response.ok || responseData.error) {
      console.error('❌ [Commission Invoice] Failed:', responseData);
      const errorMsg = responseData.error?.description || responseData.error?.message || 'Invoice creation failed';
      return new Response(
        JSON.stringify({ success: false, error: errorMsg, details: responseData.error }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const invoiceId = responseData.id;
    const invoiceUrl = responseData.short_url;

    console.log('✅ [Commission Invoice] Created successfully:', {
      invoiceId,
      invoiceUrl,
      cafe: cafe.name,
    });

    // Store commission invoice record
    await supabase
      .from('commission_invoices')
      .insert({
        cafe_id: cafe.id,
        razorpay_invoice_id: invoiceId,
        razorpay_invoice_url: invoiceUrl,
        period_start: request.startDate,
        period_end: request.endDate,
        total_orders: orders.length,
        total_revenue: totalRevenue,
        commission_rate: commissionRate,
        commission_amount: totalCommission,
        delivery_charges: totalDeliveryCharges, // tracked for settlement, not on invoice
        gst_amount: commissionGST,
        total_payable: totalPayable,
        status: 'issued',
      })
      .single();

    return new Response(
      JSON.stringify({
        success: true,
        invoice_id: invoiceId,
        invoice_url: invoiceUrl,
        cafe_name: cafe.name,
        summary: {
          period: `${startFormatted} - ${endFormatted}`,
          total_orders: orders.length,
          total_revenue: totalRevenue,
          commission_rate: commissionRate,
          commission_amount: totalCommission,
          gst_on_commission: commissionGST,
          total_payable: totalPayable,
          delivery_charges_b2c: totalDeliveryCharges, // not on invoice, tracked for settlement
          online_orders: onlinePaymentCount,
          cod_orders: codPaymentCount,
          business_model: 'technology_platform',
        },
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Commission Invoice] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

