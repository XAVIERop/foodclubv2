# Order Cancellation with Points Refund - Implementation Guide

## Overview
This implementation properly handles points refunds and reversals when orders are cancelled, ensuring users don't lose points unfairly.

## Functions Created

### 1. `refund_redeemed_points()`
**Purpose**: Refunds points that were redeemed (used) for an order when it's cancelled.

**How it works**:
- Creates a `refund` transaction with positive `points_change` (adds points back)
- Updates `cafe_loyalty_points` balance (adds points back to user)
- Always executes if `points_redeemed > 0`

**Example**:
- User redeems 50 points for an order
- Order gets cancelled
- 50 points are refunded back to user

### 2. `reverse_earned_points()`
**Purpose**: Reverses points that were earned from a completed order when it's cancelled.

**How it works**:
- Creates a `refund` transaction with negative `points_change` (deducts points)
- Updates `cafe_loyalty_points` balance (deducts points from user)
- Only executes if order was `completed` (points were actually awarded)
- Safely handles cases where user might have already spent those points

**Example**:
- Order completed, user earned 30 points
- Order gets cancelled later
- 30 points are reversed (deducted from user balance)

### 3. `cancel_order_with_reason()` (Updated)
**Purpose**: Main cancellation function that handles all aspects including points.

**What it does**:
1. Validates order can be cancelled
2. Checks if payment refund approval is needed
3. **Refunds `points_redeemed`** (always, if > 0)
4. **Reverses `points_earned`** (only if order was completed)
5. Updates order status
6. Creates notifications
7. Returns detailed result

## Cases Handled

### Case 1: Order Cancelled Before Completion (points_redeemed > 0, points_earned = 0)
**Scenario**: User redeems 50 points, order is cancelled before completion
- ✅ **Points Refunded**: 50 points added back to user balance
- ✅ **Points Reversed**: N/A (no points earned yet)
- **Result**: User gets their 50 points back

### Case 2: Order Cancelled After Completion (points_redeemed = 0, points_earned > 0)
**Scenario**: Order completed, user earned 30 points, then order is cancelled
- ✅ **Points Refunded**: N/A (no points were redeemed)
- ✅ **Points Reversed**: 30 points deducted from user balance
- **Result**: User loses the 30 points they earned (fair, since order was cancelled)

### Case 3: Order Cancelled After Completion (Both points_redeemed > 0 AND points_earned > 0)
**Scenario**: User redeems 50 points, order completes (earns 30 points), then cancelled
- ✅ **Points Refunded**: 50 points added back (redeemed points)
- ✅ **Points Reversed**: 30 points deducted (earned points)
- **Result**: Net: User gets 50 back, loses 30 = +20 points net

### Case 4: Order Cancelled Before Completion (No Points)
**Scenario**: Order cancelled, no points were used or earned
- ✅ **Points Refunded**: N/A
- ✅ **Points Reversed**: N/A
- **Result**: No points changes

### Case 5: Order Cancelled After Completion (User Already Spent Earned Points)
**Scenario**: Order completed (earned 30 points), user spent those points, then order cancelled
- ✅ **Points Reversed**: Only deducts what's available (can't go negative)
- ⚠️ **Warning**: Logs warning if can't reverse all points
- **Result**: Deducts available points, logs warning for manual review

## Transaction Records

All points operations create records in `cafe_loyalty_transactions`:

| Transaction Type | Points Change | Description |
|-----------------|---------------|-------------|
| `refund` (redeemed) | Positive (+) | "Refunded X points for cancelled order #XXX" |
| `refund` (earned) | Negative (-) | "Reversed X points from cancelled order #XXX" |

## Error Handling

- **Points refund/reversal failures don't block cancellation**: Order is still cancelled even if points operations fail
- **Warnings are logged**: If points operations fail, warnings are raised for manual review
- **Safe reversal**: Won't create negative balances when reversing earned points

## Usage

### From Application Code:
```typescript
const { data, error } = await supabase.rpc('cancel_order_with_reason', {
  p_order_id: orderId,
  p_cancelled_by: userId,
  p_cancellation_reason: 'Customer requested cancellation'
});

// Response includes:
// {
//   success: true,
//   points_refunded: true,
//   points_redeemed_refunded: 50,
//   points_reversed: false,
//   points_earned_reversed: 0
// }
```

### From SQL:
```sql
SELECT cancel_order_with_reason(
  'order-id-here'::UUID,
  'user-id-here'::UUID,
  'Cancellation reason'
);
```

## Verification Queries

### Check if points were properly refunded:
```sql
SELECT 
    o.order_number,
    o.points_redeemed,
    o.points_earned,
    COUNT(CASE WHEN clt.transaction_type = 'refund' AND clt.points_change > 0 THEN 1 END) as refunds,
    COUNT(CASE WHEN clt.transaction_type = 'refund' AND clt.points_change < 0 THEN 1 END) as reversals
FROM public.orders o
LEFT JOIN public.cafe_loyalty_transactions clt ON clt.order_id = o.id
WHERE o.status = 'cancelled'
    AND (o.points_redeemed > 0 OR o.points_earned > 0)
GROUP BY o.id, o.order_number, o.points_redeemed, o.points_earned;
```

## Migration Steps

1. **Backup**: Always backup your database before running migrations
2. **Run the script**: Execute `cancel_order_with_points_refund.sql` in Supabase SQL Editor
3. **Test**: Test with a few cancelled orders to verify points are handled correctly
4. **Monitor**: Check transaction logs to ensure refunds are working

## Important Notes

- ⚠️ **This replaces the existing `cancel_order_with_reason` function**
- ⚠️ **Points reversal only happens if order was `completed`** - this prevents reversing points for orders that never completed
- ⚠️ **Points reversal is safe** - won't create negative balances
- ✅ **All operations are logged** in `cafe_loyalty_transactions` for audit trail
- ✅ **Notifications include points information** so users know what happened

