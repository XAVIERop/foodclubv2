#!/usr/bin/env node

/**
 * Backup Verification Script
 * Checks Supabase backup status and verifies backups are working
 * 
 * Usage: node scripts/backup-check.js
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY; // Optional - for admin operations

console.log('🔍 Backup Verification Script\n');
console.log('='.repeat(50));

// Check if Supabase URL is configured
if (!SUPABASE_URL) {
  console.error('❌ Error: VITE_SUPABASE_URL not found in environment variables');
  console.error('   Please add it to .env.local');
  process.exit(1);
}

console.log('✅ Supabase URL configured');
console.log(`   URL: ${SUPABASE_URL.substring(0, 30)}...\n`);

// Check database connectivity
async function checkDatabaseConnectivity() {
  console.log('📡 Checking database connectivity...');
  
  try {
    const supabase = createClient(
      SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY || ''
    );

    // Test connection with a simple query
    const { data, error } = await supabase
      .from('orders')
      .select('id')
      .limit(1);

    if (error) {
      console.error('❌ Database connection failed:', error.message);
      return false;
    }

    console.log('✅ Database connection successful\n');
    return true;
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    return false;
  }
}

// Check critical tables
async function checkCriticalTables() {
  console.log('📊 Checking critical tables...');
  
  const criticalTables = [
    'orders',
    'users',
    'cafes',
    'menu_items',
    'order_items',
    'payment_transactions'
  ];

  try {
    const supabase = createClient(
      SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY || ''
    );

    const results = {};

    for (const table of criticalTables) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });

        if (error) {
          console.error(`   ❌ ${table}: Error - ${error.message}`);
          results[table] = { status: 'error', error: error.message };
        } else {
          console.log(`   ✅ ${table}: ${count || 0} records`);
          results[table] = { status: 'ok', count: count || 0 };
        }
      } catch (err) {
        console.error(`   ❌ ${table}: Exception - ${err.message}`);
        results[table] = { status: 'error', error: err.message };
      }
    }

    console.log('');
    return results;
  } catch (error) {
    console.error('❌ Error checking tables:', error.message);
    return null;
  }
}

// Generate backup status report
function generateReport(connectivity, tables) {
  console.log('📋 Backup Status Report');
  console.log('='.repeat(50));
  console.log(`Date: ${new Date().toISOString()}\n`);

  console.log('Database Status:');
  console.log(`  Connectivity: ${connectivity ? '✅ OK' : '❌ FAILED'}\n`);

  if (tables) {
    console.log('Table Status:');
    for (const [table, info] of Object.entries(tables)) {
      const status = info.status === 'ok' ? '✅' : '❌';
      const count = info.count !== undefined ? ` (${info.count} records)` : '';
      const error = info.error ? ` - ${info.error}` : '';
      console.log(`  ${status} ${table}${count}${error}`);
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('\n⚠️  IMPORTANT:');
  console.log('This script checks database connectivity and table status.');
  console.log('To verify actual backups, go to:');
  console.log('  Supabase Dashboard → Database → Backups\n');
  console.log('To test backup restoration:');
  console.log('  1. Go to Supabase Dashboard');
  console.log('  2. Database → Backups');
  console.log('  3. Select a backup');
  console.log('  4. Restore to a test database');
  console.log('  5. Verify data integrity\n');
}

// Main execution
async function main() {
  const connectivity = await checkDatabaseConnectivity();
  const tables = connectivity ? await checkCriticalTables() : null;
  
  generateReport(connectivity, tables);

  // Exit with appropriate code
  if (!connectivity) {
    process.exit(1);
  }

  // Check if any critical tables failed
  if (tables) {
    const failedTables = Object.values(tables).filter(t => t.status === 'error');
    if (failedTables.length > 0) {
      console.error(`\n❌ ${failedTables.length} table(s) failed checks`);
      process.exit(1);
    }
  }

  console.log('✅ All checks passed!\n');
  process.exit(0);
}

main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});









