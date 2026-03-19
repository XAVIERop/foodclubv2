-- =====================================================
-- Diagnostic Script: Check cafe loading issues
-- Run this to identify what's broken after migration
-- =====================================================

-- 1. Check if get_cafes_ordered function exists
SELECT 
  'Function exists check' as check_type,
  EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'get_cafes_ordered'
  ) as function_exists;

-- 2. Check function definition
SELECT 
  'Function definition' as check_type,
  pg_get_functiondef(oid) as function_sql
FROM pg_proc 
WHERE proname = 'get_cafes_ordered';

-- 3. Test function directly (should return cafes)
SELECT 'Testing get_cafes_ordered function...' as status;

SELECT * FROM get_cafes_ordered() LIMIT 5;

-- 4. Check if cafes table is accessible
SELECT 
  'Cafes table check' as check_type,
  COUNT(*) as total_cafes,
  COUNT(*) FILTER (WHERE is_active = true) as active_cafes
FROM public.cafes;

-- 5. Check for any locks on cafes table
SELECT 
  'Table locks check' as check_type,
  COUNT(*) as lock_count
FROM pg_locks 
WHERE relation = 'public.cafes'::regclass;

-- 6. Check if location_scope column exists and has data
SELECT 
  'Location scope check' as check_type,
  location_scope,
  COUNT(*) as cafe_count
FROM public.cafes
WHERE is_active = true
GROUP BY location_scope;

-- 7. Check RLS policies on cafes table
SELECT 
  'RLS policies check' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'cafes';

-- 8. Check if there are any active transactions blocking
SELECT 
  'Active transactions' as check_type,
  pid,
  usename,
  state,
  query_start,
  state_change,
  LEFT(query, 100) as query_preview
FROM pg_stat_activity
WHERE datname = current_database()
  AND state != 'idle'
  AND pid != pg_backend_pid()
ORDER BY query_start;

-- 9. Simple direct query to cafes (bypass RPC)
SELECT 
  'Direct cafes query test' as check_type,
  COUNT(*) as cafe_count
FROM public.cafes
WHERE is_active = true;

