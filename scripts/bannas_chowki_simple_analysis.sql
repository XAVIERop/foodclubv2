-- =====================================================
-- BANNA'S CHOWKI - SIMPLE COMPREHENSIVE ANALYSIS
-- =====================================================
-- Run each section separately for better results
-- FILTER: Shows data for Nov 2025, Dec 2025, and Jan 2026
-- Date Range: 2025-11-01 to 2026-01-31
-- =====================================================

-- =====================================================
-- SECTION 1: OVERALL SUMMARY
-- =====================================================
SELECT 
  'OVERALL SUMMARY' as report_type,
  COUNT(*) as total_orders,
  ROUND(SUM(o.total_amount), 2) as total_revenue,
  ROUND(AVG(o.total_amount), 2) as avg_order_value,
  MIN(o.created_at)::DATE as first_order_date,
  MAX(o.created_at)::DATE as last_order_date
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE;

-- =====================================================
-- SECTION 2: ORDER TYPE BREAKDOWN
-- =====================================================
SELECT 
  'ORDER TYPE BREAKDOWN' as report_type,
  CASE 
    WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN 'Dine-In'
    WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN 'Takeaway'
    WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN 'Delivery'
    WHEN o.order_type = 'dine_in' THEN 'Dine-In'
    WHEN o.order_type = 'takeaway' THEN 'Takeaway'
    ELSE 'Unknown'
  END as order_type,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as total_revenue,
  ROUND(AVG(o.total_amount), 2) as avg_order_value,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM public.orders o2 JOIN public.cafes c2 ON o2.cafe_id = c2.id WHERE (LOWER(c2.name) LIKE '%banna%chowki%' OR c2.slug = 'bannas-chowki') AND o2.created_at >= '2025-11-01'::DATE AND o2.created_at < '2026-02-01'::DATE), 2) as percentage
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY 
  CASE 
    WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN 'Dine-In'
    WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN 'Takeaway'
    WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN 'Delivery'
    WHEN o.order_type = 'dine_in' THEN 'Dine-In'
    WHEN o.order_type = 'takeaway' THEN 'Takeaway'
    ELSE 'Unknown'
  END
ORDER BY COUNT(*) DESC;

-- =====================================================
-- SECTION 3: TOP SELLING ITEMS (ALL TIME)
-- =====================================================
SELECT 
  'TOP SELLING ITEMS' as report_type,
  mi.name as item_name,
  mi.category as item_category,
  mi.price as item_price,
  SUM(oi.quantity) as total_quantity_sold,
  COUNT(DISTINCT oi.order_id) as times_ordered,
  ROUND(SUM(oi.total_price), 2) as total_revenue,
  ROUND(AVG(oi.unit_price), 2) as avg_unit_price
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.order_items oi ON o.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND mi.cafe_id = c.id
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY mi.name, mi.category, mi.price, mi.id
ORDER BY SUM(oi.quantity) DESC
LIMIT 50;

-- =====================================================
-- SECTION 4: ITEM SALES BY ORDER TYPE
-- =====================================================
SELECT 
  'ITEMS BY ORDER TYPE' as report_type,
  order_type_category as order_type,
  item_name,
  item_category,
  quantity_sold,
  revenue
FROM (
  SELECT 
    CASE 
      WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN 'Dine-In'
      WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN 'Takeaway'
      WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN 'Delivery'
      WHEN o.order_type = 'dine_in' THEN 'Dine-In'
      WHEN o.order_type = 'takeaway' THEN 'Takeaway'
      ELSE 'Unknown'
    END as order_type_category,
    mi.name as item_name,
    mi.category as item_category,
    SUM(oi.quantity) as quantity_sold,
    ROUND(SUM(oi.total_price), 2) as revenue
  FROM public.orders o
  JOIN public.cafes c ON o.cafe_id = c.id
  JOIN public.order_items oi ON o.id = oi.order_id
  JOIN public.menu_items mi ON oi.menu_item_id = mi.id
  WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
    AND mi.cafe_id = c.id
  GROUP BY 
    CASE 
      WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN 'Dine-In'
      WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN 'Takeaway'
      WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN 'Delivery'
      WHEN o.order_type = 'dine_in' THEN 'Dine-In'
      WHEN o.order_type = 'takeaway' THEN 'Takeaway'
      ELSE 'Unknown'
    END,
    mi.name, mi.category
) subquery
ORDER BY order_type_category, quantity_sold DESC;

-- =====================================================
-- SECTION 5: ITEM SALES BY CATEGORY
-- =====================================================
SELECT 
  'ITEMS BY CATEGORY' as report_type,
  mi.category as category,
  COUNT(DISTINCT mi.id) as unique_items,
  SUM(oi.quantity) as total_items_sold,
  COUNT(DISTINCT oi.order_id) as orders_with_category,
  ROUND(SUM(oi.total_price), 2) as category_revenue,
  ROUND(AVG(oi.unit_price), 2) as avg_item_price
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.order_items oi ON o.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND mi.cafe_id = c.id
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY mi.category
ORDER BY SUM(oi.total_price) DESC;

-- =====================================================
-- SECTION 6: MONTHLY BREAKDOWN (Nov, Dec, Jan)
-- =====================================================
SELECT 
  'MONTHLY BREAKDOWN' as report_type,
  TO_CHAR(o.created_at, 'Month YYYY') as month,
  DATE_TRUNC('month', o.created_at)::DATE as month_start,
  COUNT(*) as total_orders,
  COUNT(DISTINCT CASE WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN o.id END) as dinein_orders,
  COUNT(DISTINCT CASE WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN o.id END) as takeaway_orders,
  COUNT(DISTINCT CASE WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN o.id END) as delivery_orders,
  ROUND(SUM(o.total_amount), 2) as total_revenue,
  ROUND(AVG(o.total_amount), 2) as avg_order_value
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY DATE_TRUNC('month', o.created_at), TO_CHAR(o.created_at, 'Month YYYY')
ORDER BY DATE_TRUNC('month', o.created_at);

-- =====================================================
-- SECTION 7: DAILY SALES SUMMARY
-- =====================================================
SELECT 
  'DAILY SALES' as report_type,
  o.created_at::DATE as date,
  COUNT(*) as total_orders,
  COUNT(DISTINCT CASE WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN o.id END) as dinein_orders,
  COUNT(DISTINCT CASE WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN o.id END) as takeaway_orders,
  COUNT(DISTINCT CASE WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN o.id END) as delivery_orders,
  ROUND(SUM(o.total_amount), 2) as total_revenue,
  ROUND(AVG(o.total_amount), 2) as avg_order_value
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY o.created_at::DATE
ORDER BY o.created_at::DATE DESC;

-- =====================================================
-- SECTION 7: HOURLY SALES PATTERN
-- =====================================================
SELECT 
  'HOURLY SALES' as report_type,
  EXTRACT(HOUR FROM o.created_at) as hour,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as revenue
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY EXTRACT(HOUR FROM o.created_at)
ORDER BY EXTRACT(HOUR FROM o.created_at);

-- =====================================================
-- SECTION 9: DAY OF WEEK ANALYSIS
-- =====================================================
SELECT 
  'DAY OF WEEK' as report_type,
  TO_CHAR(o.created_at, 'Day') as day_name,
  EXTRACT(DOW FROM o.created_at) as day_number,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as revenue,
  ROUND(AVG(o.total_amount), 2) as avg_order_value
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY TO_CHAR(o.created_at, 'Day'), EXTRACT(DOW FROM o.created_at)
ORDER BY EXTRACT(DOW FROM o.created_at);

-- =====================================================
-- SECTION 10: ORDER STATUS BREAKDOWN
-- =====================================================
SELECT 
  'ORDER STATUS' as report_type,
  UPPER(REPLACE(o.status::TEXT, '_', ' ')) as status,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as revenue,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM public.orders o2 JOIN public.cafes c2 ON o2.cafe_id = c2.id WHERE (LOWER(c2.name) LIKE '%banna%chowki%' OR c2.slug = 'bannas-chowki') AND o2.created_at >= '2025-11-01'::DATE AND o2.created_at < '2026-02-01'::DATE), 2) as percentage
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY o.status
ORDER BY COUNT(*) DESC;

-- =====================================================
-- SECTION 11: PAYMENT METHOD BREAKDOWN
-- =====================================================
SELECT 
  'PAYMENT METHODS' as report_type,
  o.payment_method,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as revenue,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM public.orders o2 JOIN public.cafes c2 ON o2.cafe_id = c2.id WHERE (LOWER(c2.name) LIKE '%banna%chowki%' OR c2.slug = 'bannas-chowki') AND o2.created_at >= '2025-11-01'::DATE AND o2.created_at < '2026-02-01'::DATE), 2) as percentage
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY o.payment_method
ORDER BY COUNT(*) DESC;

-- =====================================================
-- SECTION 12: TOP CUSTOMERS
-- =====================================================
SELECT 
  'TOP CUSTOMERS' as report_type,
  COALESCE(p.full_name, 'Guest') as customer_name,
  p.block as customer_block,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as total_spent,
  ROUND(AVG(o.total_amount), 2) as avg_order_value,
  MIN(o.created_at)::DATE as first_order,
  MAX(o.created_at)::DATE as last_order
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.profiles p ON o.user_id = p.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY p.full_name, p.block, p.email
ORDER BY COUNT(*) DESC
LIMIT 30;

-- =====================================================
-- SECTION 13: ORDERS BY CUSTOMER BLOCK
-- =====================================================
SELECT 
  'ORDERS BY BLOCK' as report_type,
  COALESCE(p.block::TEXT, 'Unknown') as block,
  COUNT(*) as order_count,
  ROUND(SUM(o.total_amount), 2) as revenue,
  COUNT(DISTINCT o.user_id) as unique_customers
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
LEFT JOIN public.profiles p ON o.user_id = p.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY p.block
ORDER BY COUNT(*) DESC;

-- =====================================================
-- SECTION 14: COMPLETE ITEM LIST WITH ALL DETAILS
-- =====================================================
SELECT 
  'COMPLETE ITEM LIST' as report_type,
  mi.name as item_name,
  mi.category as item_category,
  mi.price as menu_price,
  SUM(oi.quantity) as total_sold,
  COUNT(DISTINCT oi.order_id) as times_ordered,
  ROUND(SUM(oi.total_price), 2) as total_revenue,
  ROUND(AVG(oi.unit_price), 2) as avg_selling_price,
  -- Breakdown by order type
  SUM(CASE WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN oi.quantity ELSE 0 END) as dinein_qty,
  SUM(CASE WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN oi.quantity ELSE 0 END) as takeaway_qty,
  SUM(CASE WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN oi.quantity ELSE 0 END) as delivery_qty,
  ROUND(SUM(CASE WHEN o.delivery_block::TEXT = 'DINE_IN' OR o.table_number IS NOT NULL THEN oi.total_price ELSE 0 END), 2) as dinein_revenue,
  ROUND(SUM(CASE WHEN o.delivery_block::TEXT = 'TAKEAWAY' THEN oi.total_price ELSE 0 END), 2) as takeaway_revenue,
  ROUND(SUM(CASE WHEN o.order_type = 'delivery' OR (o.delivery_block IS NOT NULL AND o.delivery_block::TEXT NOT IN ('DINE_IN', 'TAKEAWAY')) THEN oi.total_price ELSE 0 END), 2) as delivery_revenue
FROM public.orders o
JOIN public.cafes c ON o.cafe_id = c.id
JOIN public.order_items oi ON o.id = oi.order_id
JOIN public.menu_items mi ON oi.menu_item_id = mi.id
WHERE (LOWER(c.name) LIKE '%banna%chowki%' OR c.slug = 'bannas-chowki')
  AND mi.cafe_id = c.id
  AND o.created_at >= '2025-11-01'::DATE
  AND o.created_at < '2026-02-01'::DATE
GROUP BY mi.name, mi.category, mi.price, mi.id
ORDER BY SUM(oi.quantity) DESC;

