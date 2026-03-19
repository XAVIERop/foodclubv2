-- =====================================================
-- CHECK ORDER TYPES IN SYSTEM
-- =====================================================
-- This shows all order types and their usage
-- =====================================================

-- 1. Check order_type column values
SELECT 
  'Order Type Distribution' as check_type,
  order_type,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM public.orders
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY order_type
ORDER BY count DESC;

-- 2. Check delivery_block values (block_type enum)
SELECT 
  'Delivery Block Distribution' as check_type,
  delivery_block,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM public.orders
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY delivery_block
ORDER BY count DESC;

-- 3. Check combination of order_type and delivery_block
SELECT 
  'Order Type + Delivery Block' as check_type,
  order_type,
  delivery_block,
  COUNT(*) as count
FROM public.orders
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY order_type, delivery_block
ORDER BY count DESC;

-- 4. Check block_type enum values
SELECT 
  'Block Type Enum Values' as check_type,
  enumlabel as enum_value
FROM pg_enum
WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'block_type'
)
ORDER BY enumlabel;

-- 5. Summary
SELECT 
  'Summary' as info,
  'Based on codebase analysis:' as note,
  '1. Delivery orders (order_type = delivery, delivery_block = B1/B2/etc or OFF_CAMPUS)' as type1,
  '2. Dine-in orders (order_type = dine_in, delivery_block = DINE_IN)' as type2,
  '3. Takeaway orders (order_type = takeaway, delivery_block = TAKEAWAY)' as type3,
  '4. Table orders (order_type = table_order, for POS/table-based)' as type4;


