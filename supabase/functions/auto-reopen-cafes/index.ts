import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const DEFAULT_ALLOWED_ORIGINS = ['https://mujfoodclub.in', 'http://localhost:8080', 'http://localhost:5173']
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

function getCorsHeaders(origin: string | null) {
  const allowlist = ALLOWED_ORIGINS.length > 0 ? ALLOWED_ORIGINS : DEFAULT_ALLOWED_ORIGINS
  const resolvedOrigin = origin && allowlist.includes(origin) ? origin : allowlist[0]
  return {
    'Access-Control-Allow-Origin': resolvedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
}

interface Cafe {
  id: string;
  name: string;
  priority: number;
  accepting_orders: boolean;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'))
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🚀 Starting automated cafe reopening...')
    console.log(`⏰ Current time: ${new Date().toLocaleString()}`)

    const authHeader = req.headers.get('Authorization')
    const jwt = authHeader?.replace(/^Bearer\s+/i, '').trim()
    if (!jwt) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: missing bearer token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { data: authData, error: authError } = await supabaseClient.auth.getUser(jwt)
    const caller = authData?.user
    if (authError || !caller) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const { data: callerProfile } = await supabaseClient
      .from('profiles')
      .select('id, user_type')
      .eq('id', caller.id)
      .maybeSingle()

    if (callerProfile?.user_type !== 'super_admin') {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden: super_admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Get cafes ordered by priority
    console.log('🔍 Fetching cafes to reopen...')
    const { data: cafes, error: fetchError } = await supabaseClient
      .from('cafes')
      .select('id, name, priority, accepting_orders')
      .order('priority', { ascending: true })

    if (fetchError) {
      throw new Error(`Failed to fetch cafes: ${fetchError.message}`)
    }

    if (!cafes || cafes.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'No cafes found to reopen',
          timestamp: new Date().toISOString()
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`✅ Found ${cafes.length} cafes to reopen`)

    // Log cafes to be reopened
    console.log('\n📋 Cafes to reopen:')
    cafes.forEach((cafe: Cafe, index: number) => {
      console.log(`${index + 1}. ${cafe.name} (Priority: ${cafe.priority}, Currently: ${cafe.accepting_orders ? 'Open' : 'Closed'})`)
    })

    // Reopen all cafes
    console.log('\n🔄 Reopening cafes...')
    const results = await Promise.allSettled(
      cafes.map(async (cafe: Cafe) => {
        const { error } = await supabaseClient
          .from('cafes')
          .update({ 
            accepting_orders: true,
            updated_at: new Date().toISOString()
          })
          .eq('id', cafe.id)

        if (error) {
          throw new Error(`Failed to reopen ${cafe.name}: ${error.message}`)
        }

        console.log(`✅ Reopened: ${cafe.name} (Priority: ${cafe.priority})`)
        return { id: cafe.id, name: cafe.name, success: true }
      })
    )

    // Calculate results
    const successful = results.filter(result => result.status === 'fulfilled').length
    const failed = results.length - successful
    const successfulCafes = results
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value)

    console.log('\n📊 Reopening Summary:')
    console.log(`✅ Successfully reopened: ${successful} cafes`)
    console.log(`❌ Failed to reopen: ${failed} cafes`)

    const response = {
      success: successful > 0,
      message: `Reopened ${successful} out of ${cafes.length} cafes`,
      timestamp: new Date().toISOString(),
      details: {
        total_cafes: cafes.length,
        successful_reopenings: successful,
        failed_reopenings: failed,
        reopened_cafes: successfulCafes
      }
    }

    console.log('🎉 Automated reopening completed!')
    console.log('Response:', JSON.stringify(response, null, 2))

    return new Response(
      JSON.stringify(response),
      { 
        status: successful > 0 ? 200 : 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Automated reopening failed:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
