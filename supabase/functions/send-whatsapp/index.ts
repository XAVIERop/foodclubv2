// Supabase Edge Function to send WhatsApp messages via Aisensy
// This avoids CORS issues by making the API call server-side

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// SECURITY: API keys must come from environment variables only - no hardcoded fallbacks
const AISENSY_API_BASE_URL = Deno.env.get('AISENSY_API_BASE_URL') || 'https://backend.aisensy.com';
const AISENSY_API_KEY = Deno.env.get('AISENSY_API_KEY');
const AISENSY_PHONE_NUMBER = Deno.env.get('AISENSY_PHONE_NUMBER') || '919625851220';
const WHATSAPP_DRY_RUN = Deno.env.get('WHATSAPP_DRY_RUN') === 'true';

// Validate required environment variables
if (!AISENSY_API_KEY) {
  console.error('❌ SECURITY ERROR: AISENSY_API_KEY environment variable is not set');
  console.error('   Set it in Supabase Dashboard → Project Settings → Edge Functions → Secrets');
}

interface WhatsAppRequest {
  phoneNumber: string;
  message?: string; // Single message (for backward compatibility)
  messageParts?: string[]; // Multiple template parameters (for new format)
  campaignName?: string; // Optional: campaign name, defaults to 'Order Notification'
  orderId?: string;
  cafeId?: string;
  propertyId?: string;
  userId?: string;
}

function normalizePhone(value: string | null | undefined): string {
  return (value || '').replace(/[^0-9]/g, '');
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    // SECURITY: Validate API key is set
    if (!AISENSY_API_KEY) {
      console.error('❌ SECURITY ERROR: AISENSY_API_KEY not configured');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Server configuration error: AISENSY_API_KEY not set. Contact administrator.' 
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    const { phoneNumber, message, messageParts, campaignName, orderId, cafeId, propertyId, userId } = await req.json() as WhatsAppRequest;

    if (!phoneNumber || (!message && !messageParts)) {
      return new Response(
        JSON.stringify({ success: false, error: 'phoneNumber and message/messageParts are required' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Use messageParts if provided (4 parameters), otherwise fallback to single message
    const templateParams = messageParts && messageParts.length > 0 
      ? messageParts 
      : (message ? [message] : []);

    if (templateParams.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'message or messageParts is required' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    if (templateParams.length > 8 || templateParams.some((p) => p.length > 300)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Template parameters exceed allowed limits' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Format phone number (remove + and spaces, keep only digits)
    const cleanNumber = normalizePhone(phoneNumber);
    if (cleanNumber.length < 10 || cleanNumber.length > 15) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid destination phone number' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    if (templateParams.some((p) => !String(p || '').trim())) {
      return new Response(
        JSON.stringify({ success: false, error: 'Template parameters cannot be empty' }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    const finalCampaignName = campaignName || Deno.env.get('AISENSY_DEFAULT_CAMPAIGN_NAME') || 'Order Notification V2';
    const allowedCampaigns = new Set(['Order Notification V2', 'stay_enquiry_notification']);
    if (!allowedCampaigns.has(finalCampaignName)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden campaign' }),
        {
          status: 403,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Initialize Supabase client for authorization checks.
    const sb = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const authHeader = req.headers.get('Authorization');
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim();
    let callerId: string | null = null;
    let callerRole: string | null = null;
    if (jwt) {
      const { data: authData } = await sb.auth.getUser(jwt);
      callerId = authData?.user?.id || null;
      if (callerId) {
        const { data: profile } = await sb
          .from('profiles')
          .select('id, user_type')
          .eq('id', callerId)
          .single();
        callerRole = profile?.user_type || null;
      }
    }

    const phonesMatch = (a: string, b: string) => {
      if (!a || !b) return false;
      if (a === b) return true;
      return a.slice(-10) === b.slice(-10);
    };

    if (finalCampaignName === 'Order Notification V2') {
      if (!orderId || !cafeId) {
        return new Response(
          JSON.stringify({ success: false, error: 'orderId and cafeId are required for order campaign' }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      const { data: orderRow, error: orderErr } = await sb
        .from('orders')
        .select('id, user_id, cafe_id, created_at')
        .eq('id', orderId)
        .single();

      if (orderErr || !orderRow || orderRow.cafe_id !== cafeId) {
        return new Response(
          JSON.stringify({ success: false, error: 'Invalid order/cafe mapping' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      const { data: cafeRow } = await sb
        .from('cafes')
        .select('whatsapp_phone')
        .eq('id', cafeId)
        .single();

      const cafePhone = normalizePhone(cafeRow?.whatsapp_phone);
      if (!phonesMatch(cleanNumber, cafePhone)) {
        return new Response(
          JSON.stringify({ success: false, error: 'Destination phone is not allowed for this cafe' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      const orderAgeMs = Date.now() - new Date(orderRow.created_at).getTime();
      const isFreshOrder = Number.isFinite(orderAgeMs) && orderAgeMs >= 0 && orderAgeMs <= 20 * 60 * 1000;

      if (!callerId) {
        if (orderRow.user_id) {
          return new Response(
            JSON.stringify({ success: false, error: 'Authentication required for this order campaign' }),
            {
              status: 403,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
              },
            }
          );
        }

        if (!isFreshOrder) {
          return new Response(
            JSON.stringify({ success: false, error: 'Unauthenticated order notification window expired' }),
            {
              status: 403,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
              },
            }
          );
        }
      } else if (callerRole !== 'super_admin' && callerId !== orderRow.user_id) {
        const { data: profile } = await sb
          .from('profiles')
          .select('cafe_id, user_type')
          .eq('id', callerId)
          .single();
        const isCafeOwner = profile?.user_type === 'cafe_owner' && profile?.cafe_id === cafeId;
        let isCafeStaff = false;
        if (!isCafeOwner) {
          const { data: staffRow } = await sb
            .from('cafe_staff')
            .select('id')
            .eq('user_id', callerId)
            .eq('cafe_id', cafeId)
            .eq('is_active', true)
            .maybeSingle();
          isCafeStaff = !!staffRow;
        }

        if (!isCafeOwner && !isCafeStaff) {
          return new Response(
            JSON.stringify({ success: false, error: 'Forbidden for order campaign' }),
            {
              status: 403,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
              },
            }
          );
        }
      }
    }

    if (finalCampaignName === 'stay_enquiry_notification') {
      if (!propertyId) {
        return new Response(
          JSON.stringify({ success: false, error: 'propertyId is required for stay enquiry campaign' }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      if (!callerId) {
        return new Response(
          JSON.stringify({ success: false, error: 'Authentication required for stay enquiry campaign' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      if (userId && userId !== callerId) {
        return new Response(
          JSON.stringify({ success: false, error: 'Forbidden: user mismatch for stay enquiry campaign' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      const { data: propertyRow, error: propertyErr } = await sb
        .from('properties')
        .select('contact_whatsapp, contact_phone')
        .eq('id', propertyId)
        .single();

      if (propertyErr || !propertyRow) {
        return new Response(
          JSON.stringify({ success: false, error: 'Property not found for enquiry campaign' }),
          {
            status: 404,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }

      const ownerPhone = normalizePhone(propertyRow.contact_whatsapp || propertyRow.contact_phone);
      if (!phonesMatch(cleanNumber, ownerPhone)) {
        return new Response(
          JSON.stringify({ success: false, error: 'Destination phone is not allowed for this property' }),
          {
            status: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }
    }

    if (WHATSAPP_DRY_RUN) {
      console.log("[DRY RUN] Would send WhatsApp via Aisensy to", cleanNumber.slice(-4), ":", templateParams.join(" ").slice(0, 80) + "...");
      return new Response(
        JSON.stringify({ success: true, dryRun: true }),
        { status: 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
      );
    }

    console.log('📱 Sending WhatsApp via Aisensy:', {
      to: cleanNumber,
      templateParamsCount: templateParams.length,
      messageLength: templateParams.join(' ').length,
      apiBaseUrl: AISENSY_API_BASE_URL
    });

    // Aisensy API endpoint (from official documentation)
    const apiUrl = `${AISENSY_API_BASE_URL}/campaign/t1/api/v2`;
    
    console.log(`📡 Using Aisensy API endpoint: ${apiUrl}`);

    // Extract customer name from first parameter - try multiple patterns
    const firstParam = templateParams[0] || '';
    let customerName = 'Customer'; // Default fallback
    
    // Try to extract customer name from various patterns
    const patterns = [
      /Customer:\s*([^|]+)/,           // "Customer: John Doe |"
      /customer:\s*([^|]+)/i,          // Case insensitive
      /Customer\s+([^|]+)/,            // "Customer John Doe |"
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/, // Any capitalized name pattern
    ];
    
    for (const pattern of patterns) {
      const match = firstParam.match(pattern);
      if (match && match[1]) {
        customerName = match[1].trim();
        break;
      }
    }
    
    // Clean userName - Aisensy requires alphanumeric and spaces only, max 50 chars
    customerName = customerName
      .replace(/[^\w\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' ')    // Normalize spaces
      .trim()
      .substring(0, 50);       // Max 50 characters
    
    // If still empty or just whitespace, use default
    if (!customerName || customerName.length === 0) {
      customerName = 'Customer';
    }
    
    console.log('📋 Campaign Configuration:', {
      provided: campaignName,
      env: Deno.env.get('AISENSY_DEFAULT_CAMPAIGN_NAME'),
      final: finalCampaignName,
      templateParamsCount: templateParams.length
    });
    
    // Build paramsFallbackValue - use numeric keys "1", "2", "3", "4"
    // IMPORTANT: Don't clean templateParams themselves, only clean fallback values
    // Keep emojis and asterisks (*) for bold formatting in templateParams
    const paramsFallbackValue: Record<string, string> = {};
    templateParams.forEach((param, index) => {
      // For fallback, create a clean version but preserve emojis and asterisks
      // Remove only truly problematic characters, keep emojis, asterisks, and common punctuation
      const cleanParam = param
        .replace(/[^\w\s|.,:()*-]/g, '') // Keep safe characters including asterisks for bold
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 150); // Shorter fallback
      paramsFallbackValue[`${index + 1}`] = cleanParam || `Param ${index + 1}`;
    });
    
    // Request body - adjust based on template parameter count
    // If single parameter, use simpler format; if multiple, use full format
    const requestBody: any = {
      apiKey: AISENSY_API_KEY,
      campaignName: finalCampaignName,
      destination: cleanNumber,
      userName: customerName,
      source: AISENSY_PHONE_NUMBER,
      media: {},
      buttons: [],
      carouselCards: [],
      location: {},
      attributes: {}
    };
    
    // Add template parameters based on count
    if (templateParams.length === 1) {
      // Single parameter template
      requestBody.templateParams = templateParams[0];
      requestBody.paramsFallbackValue = { "1": paramsFallbackValue["1"] || templateParams[0].substring(0, 150) };
    } else {
      // Multi-parameter template (2, 3, 4, etc.)
      requestBody.templateParams = templateParams;
      requestBody.paramsFallbackValue = paramsFallbackValue;
    }

    try {
      // Log the actual message content being sent for debugging
      console.log('📤 Sending request to Aisensy API:', {
        url: apiUrl,
        destination: cleanNumber,
        userName: customerName,
        templateParamsCount: templateParams.length,
        templateParamsLengths: templateParams.map((p) => p.length),
        campaignName: finalCampaignName
      });

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const responseText = await response.text();
      console.log(`📥 Aisensy API Response (Status ${response.status})`, {
        responseLength: responseText.length,
        responsePreview: responseText.substring(0, 200),
      });
      
      // Log sanitized request details only (never log secret apiKey or full message content)
      const { apiKey: _redactedApiKey, ...safeRequestBody } = requestBody;
      console.log('📋 Sanitized Request Body:', JSON.stringify({
        ...safeRequestBody,
        templateParams: Array.isArray(safeRequestBody.templateParams)
          ? safeRequestBody.templateParams.map((p: string) => `len:${p.length}`)
          : typeof safeRequestBody.templateParams === 'string'
            ? `len:${safeRequestBody.templateParams.length}`
            : safeRequestBody.templateParams,
      }, null, 2));
      console.log('📋 Request Details:', {
        campaignName: finalCampaignName,
        templateParamsCount: templateParams.length,
        templateParamsLengths: templateParams.map((p) => p.length),
        userName: customerName,
        userNameLength: customerName.length,
        destinationSuffix: cleanNumber.slice(-4)
      });

      if (response.ok) {
        console.log(`✅ Successfully sent WhatsApp message via Aisensy`);
        return new Response(
          JSON.stringify({
            success: true,
            endpoint: '/campaign/t1/api/v2',
            response: responseText
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      } else {
        // Parse error response
        let errorMessage = 'Unknown error';
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.errorMessage || errorData.message || responseText;
        } catch {
          errorMessage = responseText.substring(0, 200);
        }
        
        console.error(`❌ Aisensy API error (${response.status}):`, errorMessage);
        return new Response(
          JSON.stringify({
            success: false,
            error: `Aisensy API error: ${errorMessage}`,
            status: response.status
          }),
          {
            status: response.status,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }
    } catch (error) {
      console.error('❌ Error calling Aisensy API:', error);
      return new Response(
        JSON.stringify({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

  } catch (error) {
    console.error('❌ Error in send-whatsapp function:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
});

