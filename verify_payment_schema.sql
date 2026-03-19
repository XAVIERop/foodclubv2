-- Verification Queries for Payment Schema
-- Run these in Supabase SQL Editor to verify the migration worked

-- 1. Check if payment_transactions table exists
SELECT 
  table_name,
  'Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'payment_transactions';

-- 2. Check table structure (columns)
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'payment_transactions'
ORDER BY ordinal_position;

-- 3. Check indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'payment_transactions'
ORDER BY indexname;

-- 4. Check RLS policies
SELECT 
  policyname,
  cmd as command,
  qual as using_expression
FROM pg_policies 
WHERE tablename = 'payment_transactions'
ORDER BY policyname;

-- 5. Check functions
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN ('update_payment_status', 'create_payment_refund')
ORDER BY routine_name;

-- 6. Check if payment_status was added to orders table
SELECT 
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'orders' 
AND column_name = 'payment_status';

-- 7. Summary
SELECT 
  'payment_transactions' as table_name,
  COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'payment_transactions';









