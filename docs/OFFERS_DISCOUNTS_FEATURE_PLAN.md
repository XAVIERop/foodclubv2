# Offers & Discounts Feature - Implementation Plan

## Overview
Build a comprehensive offers/discounts system that allows cafe owners to create and manage various types of offers, which are then displayed on cafe cards and cafe pages.

## Current State
- Discounts are currently hardcoded in components (Flat 10% Off, BOGO, etc.)
- No database structure for offers
- No management interface for cafe owners
- Discounts displayed in: `EnhancedCafeCard`, `MobileCafeSlideList`, `MobileFeaturedCafeCarousel`

## Feature Requirements

### Offer Types to Support

1. **Flat Discount on Items**
   - Discount percentage or fixed amount
   - Applied to specific menu items
   - Example: "10% off on Pizza"

2. **Flat Discount on Categories**
   - Discount percentage or fixed amount
   - Applied to entire category
   - Example: "15% off on Beverages"

3. **Buy One Get One (BOGO)**
   - Buy X items, get Y items free
   - Can be on items or categories
   - Example: "Buy 1 Pizza, Get 1 Free"

4. **Minimum Order Discount**
   - Order minimum amount X, get discount Y
   - Can be percentage or fixed amount
   - Example: "Order ₹500, get ₹50 off"

5. **Combination Offers**
   - Mix of above types
   - Example: "Order ₹300, get 10% off on Desserts"

### Display Requirements

1. **Cafe Cards** (Homepage, Cafe Listing)
   - Show offer badges/banners
   - Display most prominent/active offer
   - Can show multiple offers if space allows

2. **Cafe Pages** (Menu Pages)
   - Display all active offers
   - Show offers applicable to items/categories
   - Highlight discounted items
   - Show offer details in cart

3. **Cart/Checkout**
   - Apply discounts automatically
   - Show discount breakdown
   - Display savings amount

### Management Interface

1. **POS Dashboard - Offers Tab**
   - List all offers
   - Create new offer
   - Edit existing offer
   - Enable/disable offers
   - Delete offers

2. **Offer Form Fields**
   - Offer name/description
   - Offer type (dropdown)
   - Discount value (percentage/fixed amount)
   - Applicable to (items/categories/all)
   - Date range (start/end date)
   - Time range (optional)
   - Maximum uses per customer (optional)
   - Maximum total uses (optional)
   - Minimum order amount (for conditional offers)
   - Active/Inactive status

## Database Schema Design

### Table: `cafe_offers`

```sql
CREATE TABLE public.cafe_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  
  -- Basic Info
  name TEXT NOT NULL,
  description TEXT,
  offer_type TEXT NOT NULL, -- 'flat_item', 'flat_category', 'bogo', 'min_order', 'combination'
  
  -- Discount Details
  discount_type TEXT NOT NULL, -- 'percentage', 'fixed_amount'
  discount_value DECIMAL(10,2) NOT NULL, -- percentage (10.00) or amount (50.00)
  
  -- Applicability
  applicable_to_type TEXT, -- 'item', 'category', 'all', 'min_order'
  applicable_to_ids UUID[], -- Array of menu_item IDs or category names
  
  -- BOGO Specific
  bogo_buy_quantity INTEGER, -- Buy X
  bogo_get_quantity INTEGER, -- Get Y free
  
  -- Minimum Order
  min_order_amount DECIMAL(10,2),
  
  -- Validity
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  start_time TIME, -- Optional time restriction
  end_time TIME,
  
  -- Usage Limits
  max_uses_per_customer INTEGER, -- NULL = unlimited
  max_total_uses INTEGER, -- NULL = unlimited
  current_uses INTEGER DEFAULT 0,
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER DEFAULT 0, -- Higher priority shows first
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Constraints
  CHECK (discount_value > 0),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

-- Indexes
CREATE INDEX idx_cafe_offers_cafe_id ON public.cafe_offers(cafe_id);
CREATE INDEX idx_cafe_offers_active ON public.cafe_offers(is_active, cafe_id);
CREATE INDEX idx_cafe_offers_dates ON public.cafe_offers(start_date, end_date);
CREATE INDEX idx_cafe_offers_priority ON public.cafe_offers(priority DESC);
```

## Implementation Phases

### Phase 1: Database Schema & Basic Structure
1. Create `cafe_offers` table
2. Add RLS policies
3. Create helper functions for offer validation
4. Add indexes for performance

### Phase 2: Management Interface (POS Dashboard)
1. Add "Offers" tab to POS Dashboard
2. Create offers list view
3. Create offer form (create/edit)
4. Implement CRUD operations
5. Add validation logic

### Phase 3: Offer Display on Cafe Cards
1. Create hook to fetch active offers for cafe
2. Update `EnhancedCafeCard` to display offers
3. Update `MobileCafeSlideList` to display offers
4. Update `MobileFeaturedCafeCarousel` to display offers
5. Create reusable offer badge component

### Phase 4: Offer Display on Cafe Pages
1. Update `ModernMenuLayout` to show offers
2. Highlight discounted items
3. Show offer details/banner
4. Display applicable offers in cart

### Phase 5: Order Calculation & Application
1. Create offer calculation utility
2. Apply discounts in cart calculation
3. Show discount breakdown in cart
4. Store applied offers in order
5. Track offer usage

### Phase 6: Testing & Refinement
1. Test all offer types
2. Test edge cases
3. Performance optimization
4. UI/UX improvements

## Notes
- Start with Phase 1 (database schema) - let's review together before proceeding
- We'll build one phase at a time
- Each phase should be tested before moving to next
- Keep existing hardcoded discounts working during transition
- Eventually migrate hardcoded discounts to database



