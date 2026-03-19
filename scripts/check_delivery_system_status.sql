-- =====================================================
-- CHECK DELIVERY SYSTEM STATUS
-- =====================================================
-- This query checks if the delivery system has been set up
-- Run this to verify if create_delivery_system.sql has been executed
-- =====================================================

SELECT 
  '📊 Delivery System Status Check' as check_type,
  now() as checked_at;

-- 1. Check if enum types exist
SELECT 
  '1. Enum Types' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_status') 
      AND EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM pg_type WHERE typname IN ('rider_status', 'assignment_status')) as count;

-- 2. Check if tables exist
SELECT 
  '2. Tables' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_riders')
      AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_assignments')
      AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_tracking')
      AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_earnings')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('delivery_riders', 'delivery_assignments', 'delivery_tracking', 'delivery_earnings')) as count;

-- 3. Check if functions exist
SELECT 
  '3. Functions' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'calculate_distance_km')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'calculate_delivery_earnings')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_delivery_location_coords')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'auto_assign_delivery_rider')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'trigger_auto_assign_delivery')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_super_admin')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM pg_proc 
   WHERE proname IN ('calculate_distance_km', 'calculate_delivery_earnings', 'get_delivery_location_coords', 
                     'auto_assign_delivery_rider', 'trigger_auto_assign_delivery', 'is_super_admin')) as count;

-- 4. Check if columns added to orders table
SELECT 
  '4. Orders Table Columns' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'delivery_assigned_at')
      AND EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'delivery_rider_id')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'orders' 
   AND column_name IN ('delivery_assigned_at', 'delivery_rider_id')) as count;

-- 5. Check if columns added to cafes table
SELECT 
  '5. Cafes Table Columns' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' AND table_name = 'cafes' AND column_name = 'latitude')
      AND EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_schema = 'public' AND table_name = 'cafes' AND column_name = 'longitude')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' 
   AND table_name = 'cafes' 
   AND column_name IN ('latitude', 'longitude')) as count;

-- 6. Check if trigger exists
SELECT 
  '6. Trigger' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger 
                 WHERE tgname = 'auto_assign_delivery_trigger')
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM pg_trigger 
   WHERE tgname = 'auto_assign_delivery_trigger') as count;

-- 7. Check if RLS is enabled
SELECT 
  '7. RLS Enabled' as check_item,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_tables 
                 WHERE schemaname = 'public' 
                 AND tablename = 'delivery_riders' 
                 AND rowsecurity = true)
      AND EXISTS (SELECT 1 FROM pg_tables 
                   WHERE schemaname = 'public' 
                   AND tablename = 'delivery_assignments' 
                   AND rowsecurity = true)
    THEN '✅ ENABLED'
    ELSE '❌ NOT ENABLED'
  END as status,
  (SELECT COUNT(*) FROM pg_tables 
   WHERE schemaname = 'public' 
   AND tablename IN ('delivery_riders', 'delivery_assignments', 'delivery_tracking', 'delivery_earnings')
   AND rowsecurity = true) as count;

-- 8. Check if RLS policies exist
SELECT 
  '8. RLS Policies' as check_item,
  CASE 
    WHEN (SELECT COUNT(*) FROM pg_policies 
          WHERE schemaname = 'public' 
          AND tablename IN ('delivery_riders', 'delivery_assignments', 'delivery_tracking', 'delivery_earnings')) >= 10
    THEN '✅ EXISTS'
    ELSE '❌ MISSING'
  END as status,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'public' 
   AND tablename IN ('delivery_riders', 'delivery_assignments', 'delivery_tracking', 'delivery_earnings')) as count;

-- 9. Summary
SELECT 
  '📋 SUMMARY' as summary,
  CASE 
    WHEN 
      EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_status')
      AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_riders')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'auto_assign_delivery_rider')
      AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'auto_assign_delivery_trigger')
    THEN '✅ DELIVERY SYSTEM IS SET UP'
    ELSE '❌ DELIVERY SYSTEM IS NOT FULLY SET UP'
  END as overall_status;

-- 10. Detailed breakdown
SELECT 
  'delivery_riders' as table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' AND table_name = 'delivery_riders') as column_count,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'public' AND tablename = 'delivery_riders') as policy_count
UNION ALL
SELECT 
  'delivery_assignments' as table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' AND table_name = 'delivery_assignments') as column_count,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'public' AND tablename = 'delivery_assignments') as policy_count
UNION ALL
SELECT 
  'delivery_tracking' as table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' AND table_name = 'delivery_tracking') as column_count,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'public' AND tablename = 'delivery_tracking') as policy_count
UNION ALL
SELECT 
  'delivery_earnings' as table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_schema = 'public' AND table_name = 'delivery_earnings') as column_count,
  (SELECT COUNT(*) FROM pg_policies 
   WHERE schemaname = 'public' AND tablename = 'delivery_earnings') as policy_count;


