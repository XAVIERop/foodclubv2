-- =====================================================
-- QUICK CHECK: Delivery System Status
-- =====================================================
-- Quick query to check if delivery system is set up
-- =====================================================

-- Quick check - returns TRUE if system is set up
SELECT 
  CASE 
    WHEN 
      EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_status')
      AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_riders')
      AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'auto_assign_delivery_rider')
      AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'auto_assign_delivery_trigger')
    THEN '✅ Delivery System is SET UP'
    ELSE '❌ Delivery System is NOT set up - Run create_delivery_system.sql'
  END as status;

-- Check what's missing
SELECT 
  'Enum Types' as component,
  CASE WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rider_status') THEN '✅' ELSE '❌' END as rider_status,
  CASE WHEN EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status') THEN '✅' ELSE '❌' END as assignment_status
UNION ALL
SELECT 
  'Tables' as component,
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_riders') THEN '✅' ELSE '❌' END,
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'delivery_assignments') THEN '✅' ELSE '❌' END
UNION ALL
SELECT 
  'Functions' as component,
  CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'auto_assign_delivery_rider') THEN '✅' ELSE '❌' END,
  CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'calculate_delivery_earnings') THEN '✅' ELSE '❌' END
UNION ALL
SELECT 
  'Trigger' as component,
  CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'auto_assign_delivery_trigger') THEN '✅' ELSE '❌' END,
  NULL;


