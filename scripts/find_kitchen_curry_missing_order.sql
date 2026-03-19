-- Find the specific Kitchen Curry payment that's missing an order
-- Run this to identify the payment transaction

-- Option 1: Find by cafe name in metadata (if stored)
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
  pt.gateway_response->'notes'->>'customerEmail' as customer_email,
  pt.gateway_response as full_response,
  o.id as order_exists,
  o.order_number,
  p.full_name as user_name,
  p.phone as user_phone
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND (
    pt.gateway_response->>'cafeName' ILIKE '%kitchen%curry%'
    OR pt.gateway_response->'notes'->>'cafeName' ILIKE '%kitchen%curry%'
  )
  AND pt.created_at >= NOW() - INTERVAL '7 days'  -- Last 7 days
ORDER BY pt.created_at DESC;

-- Option 2: Find all recent successful Razorpay payments without orders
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
  pt.gateway_response->'notes'->>'customerEmail' as customer_email,
  p.full_name as user_name,
  p.phone as user_phone,
  o.id as order_exists
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND pt.created_at >= NOW() - INTERVAL '24 hours'  -- Last 24 hours
  AND o.id IS NULL  -- No order exists
ORDER BY pt.created_at DESC;

-- Option 3: Find Kitchen Curry cafe ID
SELECT id, name, slug
FROM cafes
WHERE name ILIKE '%kitchen%curry%'
   OR slug ILIKE '%kitchen%curry%';

-- Option 4: Find orphaned payments for The Kitchen & Curry (specific cafe ID)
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
  pt.gateway_response->'notes'->>'customerEmail' as customer_email,
  pt.gateway_response as full_response,
  p.full_name as user_name,
  p.phone as user_phone,
  p.email as user_email,
  o.id as order_exists,
  o.order_number
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.status = 'success'
  AND (
    pt.gateway_response->>'cafeName' ILIKE '%kitchen%curry%'
    OR pt.gateway_response->'notes'->>'cafeName' ILIKE '%kitchen%curry%'
    OR pt.gateway_response->'notes'->>'orderId' = '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70'
  )
  AND pt.created_at >= NOW() - INTERVAL '7 days'
  AND o.id IS NULL  -- No order exists
ORDER BY pt.created_at DESC;

