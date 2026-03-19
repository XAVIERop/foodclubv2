-- =====================================================
-- Migration Script: Update "confirmed" orders to context-aware status
-- 
-- This script migrates existing orders with status "confirmed" to the next
-- valid status based on their context (cafe location_scope and delivery_block):
-- 
-- - Dine-in/Takeaway (any cafe): confirmed → preparing
-- - Off-campus delivery: confirmed → preparing  
-- - GHS delivery: confirmed → preparing
-- 
-- The "confirmed" status is being removed from the status flow, so all
-- confirmed orders should be moved to "preparing" which is the next valid
-- status in all flows.
-- =====================================================

-- Step 1: Check current orders with "confirmed" status
SELECT 
  COUNT(*) as confirmed_orders_count,
  STRING_AGG(order_number, ', ' ORDER BY created_at DESC) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') as recent_confirmed_orders
FROM public.orders
WHERE status = 'confirmed';

-- Step 2: Show breakdown of confirmed orders by order type
SELECT 
  o.delivery_block,
  c.location_scope,
  COUNT(*) as order_count,
  STRING_AGG(o.order_number, ', ' ORDER BY o.created_at DESC) FILTER (WHERE o.created_at >= NOW() - INTERVAL '7 days') as recent_order_numbers
FROM public.orders o
LEFT JOIN public.cafes c ON c.id = o.cafe_id
WHERE o.status = 'confirmed'
GROUP BY o.delivery_block, c.location_scope
ORDER BY order_count DESC;

-- Step 3: Update all "confirmed" orders to "preparing"
-- This is safe because "preparing" is the next valid status in all flows
-- after removing "confirmed"
UPDATE public.orders
SET 
  status = 'preparing',
  status_updated_at = COALESCE(status_updated_at, NOW()),
  updated_at = NOW()
WHERE status = 'confirmed';

-- Step 4: Verify the update
SELECT 
  'Migration completed!' as status,
  COUNT(*) FILTER (WHERE status = 'confirmed') as remaining_confirmed_orders,
  COUNT(*) FILTER (WHERE status = 'preparing' AND status_updated_at >= NOW() - INTERVAL '1 minute') as newly_updated_to_preparing
FROM public.orders;

-- Step 5: Show summary of updated orders
SELECT 
  order_number,
  delivery_block,
  (SELECT location_scope FROM public.cafes WHERE id = orders.cafe_id) as cafe_location_scope,
  status,
  status_updated_at,
  created_at
FROM public.orders
WHERE status = 'preparing' 
  AND status_updated_at >= NOW() - INTERVAL '1 minute'
ORDER BY status_updated_at DESC
LIMIT 20;

-- =====================================================
-- Notes:
-- 
-- 1. All "confirmed" orders are moved to "preparing" because:
--    - Dine-in/Takeaway: received → preparing → completed (no confirmed)
--    - GHS delivery: received → preparing → on_the_way → completed (no confirmed)
--    - Off-campus delivery: received → preparing → ready → on_the_way → completed (no confirmed)
-- 
-- 2. The "preparing" status is the correct next step in all flows after removing "confirmed"
-- 
-- 3. This migration is safe to run multiple times (idempotent) - it only affects "confirmed" orders
-- 
-- 4. After running this migration, the "confirmed" status will no longer be used in new flows
--    but existing orders with that status will be migrated to "preparing"
-- =====================================================

