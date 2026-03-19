-- =====================================================
-- COMPREHENSIVE BANNA'S CHOWKI ORDER ANALYSIS
-- =====================================================
-- This query provides in-depth analysis of all orders
-- including delivery, dine-in, and takeaway breakdowns
-- =====================================================

-- First, get Banna's Chowki cafe ID
WITH cafe_info AS (
  SELECT id, name, slug
  FROM public.cafes
  WHERE LOWER(name) LIKE '%banna%chowki%' OR slug = 'bannas-chowki'
  LIMIT 1
),

-- Determine order type from order_type and delivery_block
order_types AS (
  SELECT 
    o.id,
    o.order_number,
    o.status,
    o.total_amount,
    o.payment_method,
    o.created_at,
    o.updated_at,
    o.user_id,
    o.delivery_block,
    o.table_number,
    o.order_type,
    CASE 
      WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN 'Dine-In'
      WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN 'Takeaway'
      WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN 'Delivery'
      WHEN o.order_type = 'dine_in' THEN 'Dine-In'
      WHEN o.order_type = 'takeaway' THEN 'Takeaway'
      ELSE 'Unknown'
    END as order_category,
    p.full_name as customer_name,
    p.block as customer_block,
    p.email as customer_email
  FROM public.orders o
  CROSS JOIN cafe_info c
  LEFT JOIN public.profiles p ON o.user_id = p.id
  WHERE o.cafe_id = c.id
)

-- =====================================================
-- SECTION 1: OVERALL SUMMARY
-- =====================================================
SELECT 
  '=== OVERALL SUMMARY ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Overall Summary' as section,
  'Total Orders' as metric,
  COUNT(*)::TEXT as value,
  NULL as details
FROM order_types

UNION ALL

SELECT 
  'Overall Summary' as section,
  'Total Revenue' as metric,
  '₹' || ROUND(SUM(total_amount), 2)::TEXT as value,
  NULL as details
FROM order_types

UNION ALL

SELECT 
  'Overall Summary' as section,
  'Average Order Value' as metric,
  '₹' || ROUND(AVG(total_amount), 2)::TEXT as value,
  NULL as details
FROM order_types

UNION ALL

SELECT 
  'Overall Summary' as section,
  'Date Range' as metric,
  MIN(created_at)::DATE::TEXT || ' to ' || MAX(created_at)::DATE::TEXT as value,
  NULL as details
FROM order_types

-- =====================================================
-- SECTION 2: ORDER TYPE BREAKDOWN
-- =====================================================
UNION ALL

SELECT 
  '=== ORDER TYPE BREAKDOWN ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Order Type Breakdown' as section,
  order_category as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) || ' (' || ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM order_types), 2) || '%)' as details
FROM order_types
GROUP BY order_category
ORDER BY COUNT(*) DESC

-- =====================================================
-- SECTION 3: ORDER STATUS BREAKDOWN
-- =====================================================
UNION ALL

SELECT 
  '=== ORDER STATUS BREAKDOWN ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Order Status' as section,
  UPPER(REPLACE(status, '_', ' ')) as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) || ' (' || ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM order_types), 2) || '%)' as details
FROM order_types
GROUP BY status
ORDER BY COUNT(*) DESC

-- =====================================================
-- SECTION 4: PAYMENT METHOD BREAKDOWN
-- =====================================================
UNION ALL

SELECT 
  '=== PAYMENT METHOD BREAKDOWN ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Payment Method' as section,
  payment_method as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) || ' (' || ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM order_types), 2) || '%)' as details
FROM order_types
GROUP BY payment_method
ORDER BY COUNT(*) DESC

-- =====================================================
-- SECTION 5: ITEM SALES ANALYSIS
-- =====================================================
UNION ALL

SELECT 
  '=== ITEM SALES ANALYSIS ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Top Selling Items' as section,
  mi.name as metric,
  SUM(oi.quantity)::TEXT || ' times sold' as value,
  '₹' || ROUND(SUM(oi.total_price), 2) || ' total revenue' as details
FROM order_types ot
JOIN public.order_items oi ON ot.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
CROSS JOIN cafe_info c
WHERE mi.cafe_id = c.id
GROUP BY mi.name, mi.category
ORDER BY SUM(oi.quantity) DESC
LIMIT 20

-- =====================================================
-- SECTION 6: ITEM SALES BY CATEGORY
-- =====================================================
UNION ALL

SELECT 
  '=== ITEM SALES BY CATEGORY ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Category Sales' as section,
  mi.category as metric,
  SUM(oi.quantity)::TEXT || ' items sold' as value,
  '₹' || ROUND(SUM(oi.total_price), 2) || ' revenue' as details
FROM order_types ot
JOIN public.order_items oi ON ot.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
CROSS JOIN cafe_info c
WHERE mi.cafe_id = c.id
GROUP BY mi.category
ORDER BY SUM(oi.total_price) DESC

-- =====================================================
-- SECTION 7: ITEM SALES BY ORDER TYPE
-- =====================================================
UNION ALL

SELECT 
  '=== ITEM SALES BY ORDER TYPE ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Items by Order Type' as section,
  ot.order_category || ' - ' || mi.name as metric,
  SUM(oi.quantity)::TEXT || ' sold' as value,
  '₹' || ROUND(SUM(oi.total_price), 2) as details
FROM order_types ot
JOIN public.order_items oi ON ot.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
CROSS JOIN cafe_info c
WHERE mi.cafe_id = c.id
GROUP BY ot.order_category, mi.name
ORDER BY ot.order_category, SUM(oi.quantity) DESC
LIMIT 30

-- =====================================================
-- SECTION 8: TIME-BASED ANALYSIS
-- =====================================================
UNION ALL

SELECT 
  '=== TIME-BASED ANALYSIS ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Orders by Day of Week' as section,
  TO_CHAR(created_at, 'Day') as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) as details
FROM order_types
GROUP BY TO_CHAR(created_at, 'Day'), EXTRACT(DOW FROM created_at)
ORDER BY EXTRACT(DOW FROM created_at)

UNION ALL

SELECT 
  'Orders by Hour' as section,
  EXTRACT(HOUR FROM created_at)::TEXT || ':00' as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) as details
FROM order_types
GROUP BY EXTRACT(HOUR FROM created_at)
ORDER BY EXTRACT(HOUR FROM created_at)

UNION ALL

SELECT 
  'Orders by Date' as section,
  created_at::DATE::TEXT as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) as details
FROM order_types
GROUP BY created_at::DATE
ORDER BY created_at::DATE DESC
LIMIT 30

-- =====================================================
-- SECTION 9: CUSTOMER ANALYSIS
-- =====================================================
UNION ALL

SELECT 
  '=== CUSTOMER ANALYSIS ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Top Customers' as section,
  COALESCE(customer_name, 'Guest') as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) || ' total spent' as details
FROM order_types
GROUP BY customer_name, customer_email
ORDER BY COUNT(*) DESC
LIMIT 20

UNION ALL

SELECT 
  'Orders by Block' as section,
  COALESCE(customer_block, 'Unknown') as metric,
  COUNT(*)::TEXT || ' orders' as value,
  '₹' || ROUND(SUM(total_amount), 2) as details
FROM order_types
GROUP BY customer_block
ORDER BY COUNT(*) DESC

-- =====================================================
-- SECTION 10: DETAILED ITEM LIST (ALL ITEMS SOLD)
-- =====================================================
UNION ALL

SELECT 
  '=== DETAILED ITEM LIST (ALL ITEMS SOLD) ===' as section,
  NULL as metric,
  NULL as value,
  NULL as details
FROM cafe_info

UNION ALL

SELECT 
  'Item Details' as section,
  mi.name || ' (' || mi.category || ')' as metric,
  SUM(oi.quantity)::TEXT || ' times' as value,
  '₹' || ROUND(SUM(oi.total_price), 2) || ' revenue | ₹' || ROUND(AVG(oi.unit_price), 2) || ' avg price' as details
FROM order_types ot
JOIN public.order_items oi ON ot.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
CROSS JOIN cafe_info c
WHERE mi.cafe_id = c.id
GROUP BY mi.name, mi.category, mi.id
ORDER BY SUM(oi.quantity) DESC;

-- =====================================================
-- SECTION 11: SEPARATE QUERIES FOR BETTER FORMATTING
-- =====================================================

-- Query 1: Complete Item Sales List with Order Type Breakdown
SELECT 
  '=== COMPLETE ITEM SALES WITH ORDER TYPE BREAKDOWN ===' as report_section,
  mi.name as item_name,
  mi.category as item_category,
  mi.price as item_price,
  SUM(oi.quantity) as total_quantity_sold,
  COUNT(DISTINCT oi.order_id) as times_ordered,
  ROUND(SUM(oi.total_price), 2) as total_revenue,
  ROUND(AVG(oi.unit_price), 2) as avg_unit_price,
  -- Breakdown by order type
  SUM(CASE WHEN ot.order_category = 'Delivery' THEN oi.quantity ELSE 0 END) as delivery_qty,
  SUM(CASE WHEN ot.order_category = 'Dine-In' THEN oi.quantity ELSE 0 END) as dinein_qty,
  SUM(CASE WHEN ot.order_category = 'Takeaway' THEN oi.quantity ELSE 0 END) as takeaway_qty,
  ROUND(SUM(CASE WHEN ot.order_category = 'Delivery' THEN oi.total_price ELSE 0 END), 2) as delivery_revenue,
  ROUND(SUM(CASE WHEN ot.order_category = 'Dine-In' THEN oi.total_price ELSE 0 END), 2) as dinein_revenue,
  ROUND(SUM(CASE WHEN ot.order_category = 'Takeaway' THEN oi.total_price ELSE 0 END), 2) as takeaway_revenue
FROM cafe_info c
JOIN public.orders o ON o.cafe_id = c.id
JOIN order_types ot ON ot.id = o.id
JOIN public.order_items oi ON o.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
WHERE mi.cafe_id = c.id
GROUP BY mi.name, mi.category, mi.price, mi.id
ORDER BY SUM(oi.quantity) DESC;

-- Query 2: Order Type Summary with Revenue
SELECT 
  '=== ORDER TYPE SUMMARY ===' as report_section,
  ot.order_category as order_type,
  COUNT(DISTINCT ot.id) as total_orders,
  ROUND(SUM(ot.total_amount), 2) as total_revenue,
  ROUND(AVG(ot.total_amount), 2) as avg_order_value,
  MIN(ot.total_amount) as min_order_value,
  MAX(ot.total_amount) as max_order_value,
  ROUND(COUNT(DISTINCT ot.id) * 100.0 / (SELECT COUNT(*) FROM order_types), 2) as percentage_of_orders,
  ROUND(SUM(ot.total_amount) * 100.0 / (SELECT SUM(total_amount) FROM order_types), 2) as percentage_of_revenue
FROM order_types ot
GROUP BY ot.order_category
ORDER BY COUNT(DISTINCT ot.id) DESC;

-- Query 3: Daily Sales Summary
SELECT 
  '=== DAILY SALES SUMMARY ===' as report_section,
  ot.created_at::DATE as date,
  COUNT(DISTINCT ot.id) as total_orders,
  COUNT(DISTINCT CASE WHEN ot.order_category = 'Delivery' THEN ot.id END) as delivery_orders,
  COUNT(DISTINCT CASE WHEN ot.order_category = 'Dine-In' THEN ot.id END) as dinein_orders,
  COUNT(DISTINCT CASE WHEN ot.order_category = 'Takeaway' THEN ot.id END) as takeaway_orders,
  ROUND(SUM(ot.total_amount), 2) as total_revenue,
  ROUND(SUM(CASE WHEN ot.order_category = 'Delivery' THEN ot.total_amount ELSE 0 END), 2) as delivery_revenue,
  ROUND(SUM(CASE WHEN ot.order_category = 'Dine-In' THEN ot.total_amount ELSE 0 END), 2) as dinein_revenue,
  ROUND(SUM(CASE WHEN ot.order_category = 'Takeaway' THEN ot.total_amount ELSE 0 END), 2) as takeaway_revenue
FROM order_types ot
GROUP BY ot.created_at::DATE
ORDER BY ot.created_at::DATE DESC
LIMIT 30;



