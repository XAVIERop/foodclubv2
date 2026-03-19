-- Verify Support Tables Created Successfully
-- Run this in Supabase SQL Editor to verify the migration

-- 1. Check if tables exist
SELECT 
  'Tables Check' as check_type,
  table_name,
  CASE 
    WHEN table_name IN ('support_tickets', 'support_ticket_responses') THEN '✅ Found'
    ELSE '❌ Missing'
  END as status
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('support_tickets', 'support_ticket_responses');

-- 2. Check table structure - support_tickets
SELECT 
  'support_tickets columns' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'support_tickets'
ORDER BY ordinal_position;

-- 3. Check table structure - support_ticket_responses
SELECT 
  'support_ticket_responses columns' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'support_ticket_responses'
ORDER BY ordinal_position;

-- 4. Check RLS is enabled
SELECT 
  'RLS Status' as check_type,
  tablename,
  CASE 
    WHEN rowsecurity = true THEN '✅ Enabled'
    ELSE '❌ Disabled'
  END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('support_tickets', 'support_ticket_responses');

-- 5. Check policies exist
SELECT 
  'Policies' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('support_tickets', 'support_ticket_responses')
ORDER BY tablename, policyname;

-- 6. Check indexes
SELECT 
  'Indexes' as check_type,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('support_tickets', 'support_ticket_responses')
ORDER BY tablename, indexname;

-- Success message
SELECT '✅ Support tables verification complete!' as status;









