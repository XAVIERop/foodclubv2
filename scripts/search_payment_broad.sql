-- Search for the payment more broadly
-- Payment ID: pay_SAc33W3BylEkdY
-- Razorpay Order ID: order_SAc2eC1yBxOqbl

-- Option 1: Search by payment ID (exact match)
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.gateway_transaction_id,
  pt.gateway_order_id,
  pt.amount,
  pt.status,
  pt.created_at
FROM payment_transactions pt
WHERE pt.gateway_transaction_id = 'pay_SAc33W3BylEkdY';

-- Option 2: Search by Razorpay order ID
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.gateway_transaction_id,
  pt.gateway_order_id,
  pt.amount,
  pt.status,
  pt.created_at
FROM payment_transactions pt
WHERE pt.gateway_order_id = 'order_SAc2eC1yBxOqbl';

-- Option 3: Search by partial payment ID (in case there's a prefix/suffix)
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.gateway_transaction_id,
  pt.gateway_order_id,
  pt.amount,
  pt.status,
  pt.created_at
FROM payment_transactions pt
WHERE pt.gateway_transaction_id LIKE '%SAc33W3BylEkdY%'
   OR pt.gateway_order_id LIKE '%SAc2eC1yBxOqbl%';

-- Option 4: Search by customer phone and amount around that time
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.gateway_transaction_id,
  pt.gateway_order_id,
  pt.amount,
  pt.status,
  pt.created_at,
  p.phone,
  p.full_name
FROM payment_transactions pt
LEFT JOIN profiles p ON p.id = pt.user_id
WHERE pt.gateway = 'razorpay'
  AND pt.amount BETWEEN 480.00 AND 500.00
  AND pt.created_at >= '2026-02-01 00:00:00'
  AND pt.created_at < '2026-02-02 00:00:00'
  AND (p.phone LIKE '%9172504362%' OR p.phone LIKE '%9172%504362%')
ORDER BY pt.created_at DESC;

-- Option 5: Check if payment transaction was never created
-- This would explain why there's no order - payment succeeded in Razorpay
-- but our system never created the transaction record
SELECT 
  'No payment transaction found in database' as status,
  'This means payment succeeded in Razorpay but transaction record was never created' as explanation,
  'You will need to manually create both the payment transaction and the order' as action_required;









