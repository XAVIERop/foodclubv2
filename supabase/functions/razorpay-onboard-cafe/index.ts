// Razorpay Onboard Cafe Edge Function
// Creates a Razorpay Route linked account for a cafe
// so that payments can be automatically split/settled to the cafe's bank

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

interface OnboardCafeRequest {
  cafeId: string;
  // Bank details
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName?: string;
  // Contact details (for Razorpay)
  ownerEmail: string;
  ownerPhone: string;
  // Business details
  businessName?: string;
  businessType?: string; // 'individual' | 'partnership' | 'proprietorship' | 'private_limited' etc
  // Optional legal info
  pan?: string;
  gstNumber?: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('🏪 [Razorpay Onboard Cafe] Received request');

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      return new Response(
        JSON.stringify({ success: false, error: 'Razorpay credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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

    const request: OnboardCafeRequest = await req.json();

    // Validate required fields
    if (!request.cafeId || !request.accountHolderName || !request.accountNumber || !request.ifscCode || !request.ownerEmail || !request.ownerPhone) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields: cafeId, accountHolderName, accountNumber, ifscCode, ownerEmail, ownerPhone' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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

    // Get cafe details
    const { data: cafe, error: cafeError } = await supabase
      .from('cafes')
      .select('id, name, slug, location, phone, razorpay_linked_account_id')
      .eq('id', request.cafeId)
      .single();

    if (cafeError || !cafe) {
      return new Response(
        JSON.stringify({ success: false, error: 'Cafe not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if already onboarded
    if (cafe.razorpay_linked_account_id) {
      console.log('⚠️ [Razorpay Onboard Cafe] Cafe already has linked account:', cafe.razorpay_linked_account_id);
      return new Response(
        JSON.stringify({
          success: true,
          already_onboarded: true,
          linked_account_id: cafe.razorpay_linked_account_id,
          message: 'Cafe already has a Razorpay linked account'
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authString = btoa(`${keyId}:${keySecret}`);
    const businessName = request.businessName || cafe.name;

    // =========================================================
    // STEP 1: Create Razorpay Route Linked Account
    // Using Razorpay Route 2.0 Account API
    // =========================================================

    const accountPayload: any = {
      email: request.ownerEmail,
      phone: request.ownerPhone.replace(/^\+91/, '').replace(/\D/g, ''), // Clean phone number
      type: 'route',
      legal_business_name: businessName,
      business_type: request.businessType || 'not_yet_categorised',
      contact_name: request.accountHolderName,
      profile: {
        category: 'food',
        subcategory: 'restaurant',
        addresses: {
          registered: {
            street1: cafe.location || 'MUJ Campus',
            city: 'Jaipur',
            state: 'Rajasthan',
            postal_code: '303012',
            country: 'IN'
          }
        }
      },
      legal_info: {} as any,
      bank_account: {
        beneficiary_name: request.accountHolderName,
        ifsc_code: request.ifscCode,
        account_number: request.accountNumber
      },
      notes: {
        cafe_id: request.cafeId,
        cafe_name: cafe.name,
        platform: 'Food Club'
      }
    };

    // Add legal info if provided
    if (request.pan) {
      accountPayload.legal_info.pan = request.pan;
    }
    if (request.gstNumber) {
      accountPayload.legal_info.gst = request.gstNumber;
    }

    console.log('🏪 [Razorpay Onboard Cafe] Creating linked account for:', {
      cafeId: request.cafeId,
      cafeName: cafe.name,
      email: request.ownerEmail,
      phone: request.ownerPhone
    });

    // Try Route 2.0 Account creation
    let linkedAccountId: string | null = null;
    let accountCreationMethod = '';

    // Attempt 1: Route 2.0 (/v2/accounts)
    try {
      const accountResponse = await fetch('https://api.razorpay.com/v2/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${authString}`
        },
        body: JSON.stringify(accountPayload)
      });

      const accountData = await accountResponse.json();

      if (accountResponse.ok && accountData.id) {
        linkedAccountId = accountData.id;
        accountCreationMethod = 'route_v2';
        console.log('✅ [Razorpay Onboard Cafe] Route 2.0 account created:', linkedAccountId);
      } else {
        console.warn('⚠️ [Razorpay Onboard Cafe] Route 2.0 failed:', accountData.error || accountData);
        // Will try fallback below
      }
    } catch (e) {
      console.warn('⚠️ [Razorpay Onboard Cafe] Route 2.0 error:', e);
    }

    // Attempt 2: If Route 2.0 failed, try creating Contact + Fund Account (for Payouts/RazorpayX)
    let contactId: string | null = null;
    let fundAccountId: string | null = null;

    if (!linkedAccountId) {
      console.log('🔄 [Razorpay Onboard Cafe] Trying Contact + Fund Account approach...');

      // Create Contact
      try {
        const contactResponse = await fetch('https://api.razorpay.com/v1/contacts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${authString}`
          },
          body: JSON.stringify({
            name: request.accountHolderName,
            email: request.ownerEmail,
            contact: request.ownerPhone.replace(/^\+91/, '').replace(/\D/g, ''),
            type: 'vendor',
            reference_id: request.cafeId,
            notes: {
              cafe_id: request.cafeId,
              cafe_name: cafe.name,
              platform: 'Food Club'
            }
          })
        });

        const contactData = await contactResponse.json();

        if (contactResponse.ok && contactData.id) {
          contactId = contactData.id;
          console.log('✅ [Razorpay Onboard Cafe] Contact created:', contactId);

          // Create Fund Account
          const fundAccountResponse = await fetch('https://api.razorpay.com/v1/fund_accounts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${authString}`
            },
            body: JSON.stringify({
              contact_id: contactId,
              account_type: 'bank_account',
              bank_account: {
                name: request.accountHolderName,
                ifsc: request.ifscCode,
                account_number: request.accountNumber
              }
            })
          });

          const fundAccountData = await fundAccountResponse.json();

          if (fundAccountResponse.ok && fundAccountData.id) {
            fundAccountId = fundAccountData.id;
            accountCreationMethod = 'contacts_fund_accounts';
            console.log('✅ [Razorpay Onboard Cafe] Fund account created:', fundAccountId);
          } else {
            console.error('❌ [Razorpay Onboard Cafe] Fund account creation failed:', fundAccountData);
          }
        } else {
          console.error('❌ [Razorpay Onboard Cafe] Contact creation failed:', contactData);
        }
      } catch (e) {
        console.error('❌ [Razorpay Onboard Cafe] Contact/Fund account error:', e);
      }
    }

    // Check if we got any account
    if (!linkedAccountId && !fundAccountId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to create Razorpay account. Please ensure Route API or RazorpayX Payouts is enabled on your Razorpay account. Contact Razorpay support if needed.',
          details: 'Both Route 2.0 and Contact/Fund Account creation failed.'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // =========================================================
    // STEP 2: Save to database
    // =========================================================

    // Update cafe with Razorpay account details
    const updateData: any = {
      razorpay_account_verified: true
    };

    if (linkedAccountId) {
      updateData.razorpay_linked_account_id = linkedAccountId;
    }
    if (fundAccountId) {
      updateData.razorpay_fund_account_id = fundAccountId;
    }

    const { error: updateError } = await supabase
      .from('cafes')
      .update(updateData)
      .eq('id', request.cafeId);

    if (updateError) {
      console.error('❌ [Razorpay Onboard Cafe] Failed to update cafe:', updateError);
    }

    // Save bank account details
    const { error: bankError } = await supabase
      .from('cafe_bank_accounts')
      .upsert({
        cafe_id: request.cafeId,
        account_holder_name: request.accountHolderName,
        account_number: request.accountNumber,
        ifsc_code: request.ifscCode,
        bank_name: request.bankName || null,
        razorpay_contact_id: contactId,
        razorpay_fund_account_id: fundAccountId,
        is_active: true,
        is_verified: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'cafe_id,account_number,ifsc_code'
      });

    if (bankError) {
      console.error('⚠️ [Razorpay Onboard Cafe] Failed to save bank details:', bankError);
    }

    console.log('✅ [Razorpay Onboard Cafe] Cafe onboarded successfully:', {
      cafeId: request.cafeId,
      cafeName: cafe.name,
      method: accountCreationMethod,
      linkedAccountId,
      fundAccountId
    });

    return new Response(
      JSON.stringify({
        success: true,
        linked_account_id: linkedAccountId,
        fund_account_id: fundAccountId,
        contact_id: contactId,
        method: accountCreationMethod,
        cafe_name: cafe.name,
        message: `Cafe "${cafe.name}" onboarded successfully for auto-settlement`
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ [Razorpay Onboard Cafe] Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});



