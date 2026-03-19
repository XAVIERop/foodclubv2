# Quick Recovery Steps for Shubham's Kitchen Curry Order

## Payment Details
- **Razorpay Payment ID:** `pay_SAc33W3BylEkdY`
- **Razorpay Order ID:** `order_SAc2eC1yBxOqbl`
- **Amount:** ₹500.00 (₹480.00 net after ₹20 refund)
- **Customer:** Shubham Poddar
- **Phone:** +91 9172 504362
- **Email:** shubham.2503120035@muj.manipal.edu
- **Cafe:** The Kitchen & Curry
- **Date:** February 1, 2026, 1:40 AM

## Step 1: Verify Payment Transaction

Run this query to confirm the payment exists:

```sql
SELECT 
  pt.id as transaction_id,
  pt.order_id,
  pt.user_id,
  pt.amount,
  pt.gateway_order_id as razorpay_order_id,
  pt.gateway_transaction_id as razorpay_payment_id,
  pt.status as payment_status,
  pt.created_at,
  p.full_name,
  p.phone,
  o.id as order_exists
FROM payment_transactions pt
LEFT JOIN profiles p ON p.id = pt.user_id
LEFT JOIN orders o ON o.id = pt.order_id
WHERE pt.gateway_transaction_id = 'pay_SAc33W3BylEkdY';
```

## Step 2: Get Order Details from Customer

Contact Shubham (+91 9172 504362) and ask:
1. **What items did you order?** (need menu_item_id, quantity, price for each)
2. **What was the delivery type?** (delivery/dine_in/takeaway)
3. **What block/address?** (if delivery)
4. **Any discounts/coupons used?**

## Step 3: Find Menu Items

Once you know what was ordered, find the menu_item_ids:

```sql
-- Find menu items for Kitchen Curry
SELECT id, name, price
FROM menu_items
WHERE cafe_id = '1fb8898a-8466-4ee5-83ff-af5fa3fb3f70'
ORDER BY name;
```

## Step 4: Create Order

Use `scripts/recover_shubham_order.sql` and:
1. Update `v_order_items` with the actual items in JSON format
2. Update `v_delivery_block` and `v_order_type`
3. Uncomment the order creation code
4. Run the script

Example order_items format:
```json
[
  {
    "menu_item_id": "uuid-here",
    "quantity": 2,
    "price": 150.00,
    "customizations": []
  },
  {
    "menu_item_id": "another-uuid",
    "quantity": 1,
    "price": 200.00,
    "customizations": []
  }
]
```

## Step 5: Verify Recovery

After creating the order, verify:

```sql
SELECT 
  o.id,
  o.order_number,
  o.total_amount,
  o.payment_status,
  o.status,
  pt.id as payment_transaction_id,
  pt.status as payment_status_in_transaction
FROM orders o
JOIN payment_transactions pt ON pt.order_id = o.id
WHERE pt.gateway_transaction_id = 'pay_SAc33W3BylEkdY';
```

## Notes
- The payment shows a ₹20 refund - you may need to adjust the order total
- Original amount was ₹500.00, net after refund is ₹480.00
- Check if the refund was for a specific item or discount









