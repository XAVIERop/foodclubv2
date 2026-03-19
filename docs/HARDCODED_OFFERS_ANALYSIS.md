# 🔍 Hardcoded Offers Analysis

**Date:** 2025-01-16  
**Status:** Found 3 types of hardcoded offers

## 📋 Summary

Yes, there are **hardcoded offers** in the codebase. Here's what I found:

---

## 1. **Food Club Discount** (Hardcoded by Cafe Name)

**Location:** `src/pages/Checkout.tsx` (lines 376-514)

### Discount Rates:
- **CHATKARA**: 10% (all order types)
- **COOK HOUSE**: 
  - 10% for delivery orders
  - 5% for dine-in/takeaway orders
- **Mini Meals**: 10%
- **Taste of India**: 10%
- **Food Court**: 5%

### Code:
```typescript
const isEligibleForDiscount = cafe?.name === 'CHATKARA' || 
                              cafe?.name === 'COOK HOUSE' || 
                              cafe?.name?.toLowerCase().includes('mini meals') || 
                              cafe?.name === 'MINI MEALS' ||
                              cafe?.name?.toLowerCase().includes('taste of india') ||
                              cafe?.name?.toLowerCase().includes('food court') || 
                              cafe?.name === 'FOOD COURT';

// Discount calculation
if (cafe?.name === 'CHATKARA') {
  discountRate = 0.10; // 10%
} else if (cafe?.name === 'COOK HOUSE') {
  if (deliveryDetails.orderType === 'delivery') {
    discountRate = 0.10; // 10% for delivery
  } else {
    discountRate = 0.05; // 5% for dine-in/takeaway
  }
} else if (cafe?.name?.toLowerCase().includes('mini meals')) {
  discountRate = 0.10; // 10%
} else if (cafe?.name?.toLowerCase().includes('taste of india')) {
  discountRate = 0.10; // 10%
} else if (cafe?.name?.toLowerCase().includes('food court')) {
  discountRate = 0.05; // 5%
}
```

### Also Used In:
- `src/pages/POSDashboard.tsx` (line 1754) - Receipt printing shows "Food Club Discount: -10%"
- `src/services/printNodeService.ts` - Receipt formatting

---

## 2. **Hardcoded Coupon Codes** (Manual Order Entry)

**Location:** `src/components/ManualOrderEntry.tsx` (lines 382-387)

### Available Coupons:
```typescript
const availableCoupons = {
  'WELCOME10': { 
    discount_type: 'percentage', 
    discount_value: 10, 
    min_order_amount: 100, 
    max_discount: 50 
  },
  'SAVE50': { 
    discount_type: 'fixed', 
    discount_value: 50, 
    min_order_amount: 200, 
    max_discount: 50 
  },
  'STUDENT15': { 
    discount_type: 'percentage', 
    discount_value: 15, 
    min_order_amount: 150, 
    max_discount: 100 
  }
};
```

### Details:
- **WELCOME10**: 10% off, min ₹100, max discount ₹50
- **SAVE50**: ₹50 off, min ₹200
- **STUDENT15**: 15% off, min ₹150, max discount ₹100

---

## 3. **Receipt Display Discount** (POS Dashboard)

**Location:** `src/pages/POSDashboard.tsx` (line 1754)

Shows "Food Club Discount: -10%" on receipts (except for Grabit cafe).

---

## 🎯 Recommendations

### Option 1: Move to Database (Recommended)
1. Create a `food_club_discounts` table or add columns to `cafes` table:
   ```sql
   ALTER TABLE cafes ADD COLUMN food_club_discount_rate DECIMAL(5,2);
   ALTER TABLE cafes ADD COLUMN food_club_discount_delivery_rate DECIMAL(5,2);
   ALTER TABLE cafes ADD COLUMN food_club_discount_dine_in_rate DECIMAL(5,2);
   ```

2. Move coupon codes to `cafe_offers` table with `offer_type = 'coupon'`

3. Update code to fetch from database instead of hardcoded values

### Option 2: Keep Hardcoded (Quick Fix)
- Document all hardcoded offers clearly
- Add comments explaining why they're hardcoded
- Create a configuration file for easier management

### Option 3: Hybrid Approach
- Keep Food Club discount in database (cafe-specific settings)
- Move coupons to `cafe_offers` table
- Remove hardcoded logic

---

## 📝 Files to Update (if moving to database)

1. `src/pages/Checkout.tsx` - Remove hardcoded discount logic
2. `src/components/ManualOrderEntry.tsx` - Fetch coupons from database
3. `src/pages/POSDashboard.tsx` - Fetch discount rate from cafe data
4. `src/services/printNodeService.ts` - Use cafe discount rate from database

---

## ✅ Current Database Offers System

**Good News:** You already have a `cafe_offers` table that supports:
- Flat discounts (item/category/all)
- BOGO offers
- Minimum order discounts
- Percentage or fixed amount discounts
- Date/time restrictions
- Usage limits

**The hardcoded offers should be migrated to use this system!**

---

## 🚀 Next Steps

1. **Decide:** Keep hardcoded or move to database?
2. **If moving to database:**
   - Add discount rate columns to `cafes` table
   - Create coupon codes in `cafe_offers` table
   - Update code to fetch from database
3. **Test:** Verify all discounts work correctly after migration

