-- Find the specific payment by Razorpay Payment ID
-- Payment ID from Razorpay dashboard: pay_SAc33W3BylEkdY
-- Razorpay Order ID: order_SAc2eC1yBxOqbl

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
  pt.gateway_response->'notes'->>'orderId' as order_id_in_notes,
  pt.gateway_response as full_response,
  p.full_name as user_name,
  p.phone as user_phone,
  p.email as user_email,
  o.id as order_exists,
  o.order_number,
  o.status as order_status
FROM payment_transactions pt
LEFT JOIN orders o ON o.id = pt.order_id
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway_transaction_id = 'pay_SAc33W3BylEkdY'
   OR pt.gateway_order_id = 'order_SAc2eC1yBxOqbl';









