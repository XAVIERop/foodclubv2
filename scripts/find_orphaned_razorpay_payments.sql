-- Find orphaned Razorpay payment transactions (payments without orders)
-- This helps identify cases where payment succeeded but order creation failed

-- Find successful Razorpay payments that don't have a corresponding order
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.status as payment_status,
  pt.created_at as payment_created_at,
  pt.paid_at,
  pt.gateway_response,
  o.id as order_exists,
  o.order_number,
  o.status as order_status,
  o.payment_status as order_payment_status
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND o.id IS NULL  -- No corresponding order
ORDER BY pt.created_at DESC
LIMIT 50;

-- Find payments for Kitchen Curry specifically
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.status as payment_status,
  pt.created_at as payment_created_at,
  pt.paid_at,
  pt.gateway_response,
  o.id as order_exists,
  o.order_number,
  o.status as order_status,
  o.payment_status as order_payment_status,
  c.name as cafe_name
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN cafes c ON c.id = o.cafe_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND (c.name ILIKE '%kitchen%curry%' OR pt.gateway_response->>'cafeName' ILIKE '%kitchen%curry%')
ORDER BY pt.created_at DESC
LIMIT 20;

-- Find recent successful Razorpay payments (last 24 hours) without orders
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.status as payment_status,
  pt.created_at as payment_created_at,
  pt.paid_at,
  pt.gateway_response->>'cafeName' as cafe_name_from_metadata,
  o.id as order_exists
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.created_at >= NOW() - INTERVAL '24 hours'
  AND o.id IS NULL
ORDER BY pt.created_at DESC;









