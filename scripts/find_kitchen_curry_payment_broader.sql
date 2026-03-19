-- Broader search for Kitchen Curry payment issues
-- This checks multiple scenarios

-- Option 1: Find ALL successful Razorpay payments (even if they have order_id)
-- and check if the order actually exists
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
  pt.gateway_response->>'cafeName' as cafe_name,
  pt.gateway_response->'notes'->>'customerName' as customer_name,
  pt.gateway_response->'notes'->>'customerPhone' as customer_phone,
  p.full_name as user_name,
  p.phone as user_phone,
  o.id as order_exists,
  o.order_number,
  o.cafe_id as order_cafe_id,
  c.name as order_cafe_name,
  o.status as order_status
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
LEFT JOIN cafes c ON c.id = o.cafe_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.created_at >= NOW() - INTERVAL '7 days'
  AND (
    -- Check if cafe name in metadata matches
    pt.gateway_response->>'cafeName' ILIKE '%kitchen%curry%'
    OR pt.gateway_response->'notes'->>'cafeName' ILIKE '%kitchen%curry%'
    -- OR check if order exists and is for Kitchen Curry
    OR (o.id IS NOT NULL AND o.cafe_id = '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70')
  )
ORDER BY pt.created_at DESC;

-- Option 2: Find payments where order_id exists but order doesn't (deleted order)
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
  pt.gateway_response->>'cafeName' as cafe_name,
  p.full_name as user_name,
  p.phone as user_phone
FROM payment_transactions pt
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.order_id IS NOT NULL
  AND pt.created_at >= NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.id = pt.order_id
  )
ORDER BY pt.created_at DESC;

-- Option 3: Find ALL recent successful Razorpay payments (last 24 hours)
-- to see if we can identify the Kitchen Curry one by amount or other details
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
  pt.gateway_response->>'cafeName' as cafe_name,
  pt.gateway_response->'notes'->>'customerName' as customer_name,
  pt.gateway_response->'notes'->>'customerPhone' as customer_phone,
  pt.gateway_response as full_metadata,
  p.full_name as user_name,
  p.phone as user_phone,
  o.id as order_exists,
  o.order_number,
  o.cafe_id,
  c.name as order_cafe_name
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
LEFT JOIN cafes c ON c.id = o.cafe_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY pt.created_at DESC
LIMIT 20;

-- Option 4: Check if there are any orders for Kitchen Curry today that might be missing payment
SELECT 
  o.id as order_id,
  o.order_number,
  o.user_id,
  o.total_amount,
  o.payment_method,
  o.payment_status,
  o.status as order_status,
  o.created_at,
  p.full_name as customer_name,
  p.phone as customer_phone,
  pt.id as payment_transaction_exists,
  pt.status as payment_status_in_transaction
FROM orders o
LEFT JOIN profiles p ON p.id = o.user_id
LEFT JOIN payment_transactions pt ON pt.order_id = o.id AND pt.gateway = 'razorpay'
WHERE o.cafe_id = '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70'
  AND o.created_at >= NOW() - INTERVAL '24 hours'
  AND o.payment_method = 'razorpay'
ORDER BY o.created_at DESC;









