// =====================================================
// CREATE DELIVERY RIDER AUTH ACCOUNTS
// =====================================================
// Creates auth accounts for delivery riders and links them
// =====================================================

import { createClient } from '@supabase/supabase-js';

// Load environment variables (optional - can also use export in terminal)
try {
  const dotenv = await import('dotenv');
  dotenv.config();
} catch (e) {
  // dotenv not installed, use environment variables directly
  console.log('💡 Using environment variables directly (dotenv not installed)');
}

// Get Supabase configuration from environment
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   - VITE_SUPABASE_URL or SUPABASE_URL');
  console.error('   - SUPABASE_SERVICE_ROLE_KEY');
  console.error('\n💡 To get your service role key:');
  console.error('   1. Go to Supabase Dashboard → Settings → API');
  console.error('   2. Copy the "service_role" key (NOT the anon key)');
  console.error('   3. Set it as: export SUPABASE_SERVICE_ROLE_KEY="your-key"');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Rider credentials
const riders = [
  {
    email: 'rider1@mujfoodclub.in',
    password: 'Rider1@2024', // Change this to a secure password
    fullName: 'Rider 1',
    phone: '+919876543210'
  },
  {
    email: 'rider2@mujfoodclub.in',
    password: 'Rider2@2024', // Change this to a secure password
    fullName: 'Rider 2',
    phone: '+919876543211'
  }
];

async function createRiderAuthAccounts() {
  console.log('🚀 Starting delivery rider account creation...\n');
  
  const results = [];
  
  for (const rider of riders) {
    try {
      console.log(`📦 Processing ${rider.fullName} (${rider.email})...`);
      
      // Check if rider exists in delivery_riders table
      const { data: existingRider, error: riderError } = await supabase
        .from('delivery_riders')
        .select('id, user_id, email')
        .eq('email', rider.email)
        .single();
      
      if (riderError && riderError.code !== 'PGRST116') {
        console.error(`❌ Error checking rider: ${riderError.message}`);
        results.push({ 
          rider: rider.fullName, 
          email: rider.email, 
          status: 'failed', 
          error: riderError.message 
        });
        continue;
      }
      
      if (!existingRider) {
        console.error(`❌ Rider not found in delivery_riders table: ${rider.email}`);
        console.error(`   Please create the rider first using scripts/quick_create_test_riders.sql`);
        results.push({ 
          rider: rider.fullName, 
          email: rider.email, 
          status: 'failed', 
          error: 'Rider not found in database' 
        });
        continue;
      }
      
      if (existingRider.user_id) {
        console.log(`⚠️  Rider already has auth account linked (user_id: ${existingRider.user_id})`);
        results.push({ 
          rider: rider.fullName, 
          email: rider.email, 
          status: 'skipped', 
          message: 'Already has auth account' 
        });
        continue;
      }
      
      // Check if auth user already exists
      const { data: existingAuthUser } = await supabase.auth.admin.listUsers();
      const authUser = existingAuthUser?.users?.find(u => u.email === rider.email);
      
      let userId;
      
      if (authUser) {
        console.log(`⚠️  Auth user already exists: ${authUser.id}`);
        userId = authUser.id;
      } else {
        // Create auth user
        console.log(`   Creating auth user...`);
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: rider.email,
          password: rider.password,
          email_confirm: true, // Auto-confirm email
          user_metadata: {
            full_name: rider.fullName,
            phone: rider.phone,
            user_type: 'delivery_rider'
          }
        });
        
        if (authError) {
          console.error(`❌ Failed to create auth user: ${authError.message}`);
          results.push({ 
            rider: rider.fullName, 
            email: rider.email, 
            status: 'failed', 
            error: authError.message 
          });
          continue;
        }
        
        userId = authData.user.id;
        console.log(`✅ Created auth user: ${userId}`);
      }
      
      // Link user_id to delivery_riders table
      console.log(`   Linking user_id to delivery_riders...`);
      const { error: linkError } = await supabase
        .from('delivery_riders')
        .update({ user_id: userId })
        .eq('id', existingRider.id);
      
      if (linkError) {
        console.error(`❌ Failed to link user_id: ${linkError.message}`);
        results.push({ 
          rider: rider.fullName, 
          email: rider.email, 
          status: 'partial', 
          error: linkError.message 
        });
        continue;
      }
      
      console.log(`✅ Successfully linked user_id to rider\n`);
      results.push({ 
        rider: rider.fullName, 
        email: rider.email, 
        status: 'success',
        userId: userId
      });
      
    } catch (error) {
      console.error(`❌ Unexpected error for ${rider.fullName}:`, error.message);
      results.push({ 
        rider: rider.fullName, 
        email: rider.email, 
        status: 'failed', 
        error: error.message 
      });
    }
  }
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY');
  console.log('='.repeat(60));
  
  const successful = results.filter(r => r.status === 'success').length;
  const skipped = results.filter(r => r.status === 'skipped').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const partial = results.filter(r => r.status === 'partial').length;
  
  console.log(`✅ Successful: ${successful}`);
  console.log(`⏭️  Skipped: ${skipped}`);
  console.log(`⚠️  Partial: ${partial}`);
  console.log(`❌ Failed: ${failed}`);
  
  if (failed > 0 || partial > 0) {
    console.log('\n❌ Issues:');
    results.filter(r => r.status === 'failed' || r.status === 'partial').forEach(r => {
      console.log(`  - ${r.rider} (${r.email}): ${r.error || r.message}`);
    });
  }
  
  console.log('\n🔑 LOGIN CREDENTIALS:');
  console.log('='.repeat(60));
  results.forEach(r => {
    const rider = riders.find(rd => rd.email === r.email);
    if (rider && (r.status === 'success' || r.status === 'skipped')) {
      console.log(`${rider.fullName}:`);
      console.log(`  Email: ${rider.email}`);
      console.log(`  Password: ${rider.password}`);
      console.log(`  Portal: /rider-portal`);
      console.log('');
    }
  });
  
  console.log('✅ Done!');
}

// Run the script
createRiderAuthAccounts().catch(console.error);

