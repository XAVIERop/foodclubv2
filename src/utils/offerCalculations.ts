import { CafeOffer } from '@/hooks/useCafeOffers';

export interface CartItem {
  item: any;
  quantity: number;
  notes?: string;
}

export interface AppliedOffer {
  offer: CafeOffer;
  discountAmount: number;
  appliedToItems: string[]; // Item IDs that got the discount
}

export interface OfferCalculationResult {
  originalTotal: number;
  discountAmount: number;
  finalTotal: number;
  appliedOffers: AppliedOffer[];
}

/**
 * Check if an item is covered by an offer
 */
export const isItemCoveredByOffer = (item: any, offer: CafeOffer): boolean => {
  if (!offer || !item) return false;

  switch (offer.applicable_to_type) {
    case 'item':
      if (offer.applicable_to_ids && Array.isArray(offer.applicable_to_ids)) {
        // For grouped items with portions, check portion IDs
        if (item.portions && Array.isArray(item.portions)) {
          return item.portions.some((portion: any) => 
            offer.applicable_to_ids!.includes(portion.id)
          );
        }
        // For regular items, check item ID
        return offer.applicable_to_ids.includes(item.id);
      }
      return false;

    case 'category':
      if (offer.applicable_to_categories && Array.isArray(offer.applicable_to_categories)) {
        return offer.applicable_to_categories.includes(item.category);
      }
      return false;

    case 'all':
      return true;

    case 'min_order':
      // Min order offers are handled separately
      return false;

    default:
      return false;
  }
};

/**
 * Calculate discount for a single item based on an offer
 */
const calculateItemDiscount = (
  item: any,
  quantity: number,
  offer: CafeOffer
): number => {
  if (!isItemCoveredByOffer(item, offer)) return 0;

  const itemPrice = item.price || 0;
  const itemTotal = itemPrice * quantity;

  if (offer.discount_type === 'percentage') {
    return (itemTotal * offer.discount_value) / 100;
  } else {
    // Fixed amount discount - apply per item or per order?
    // For now, apply per item (can be adjusted)
    return Math.min(offer.discount_value * quantity, itemTotal);
  }
};

/**
 * Calculate BOGO discount
 */
const calculateBOGODiscount = (
  cart: { [key: string]: CartItem },
  offer: CafeOffer,
  menuItems: any[]
): { discountAmount: number; appliedToItems: string[] } => {
  if (offer.offer_type !== 'bogo' || !offer.bogo_buy_quantity || !offer.bogo_get_quantity) {
    return { discountAmount: 0, appliedToItems: [] };
  }

  const buyQty = offer.bogo_buy_quantity;
  const getQty = offer.bogo_get_quantity;
  let totalDiscount = 0;
  const appliedItems: string[] = [];

  // Get items covered by this BOGO offer
  const coveredItems = Object.values(cart).filter(({ item }) => 
    isItemCoveredByOffer(item, offer)
  );

  // Sort items by price (cheapest first if bogo_cheapest_free is true)
  const sortedItems = [...coveredItems].sort((a, b) => {
    const priceA = a.item.price || 0;
    const priceB = b.item.price || 0;
    return offer.bogo_cheapest_free ? priceA - priceB : priceB - priceA;
  });

  // Calculate BOGO: For every (buyQty + getQty) items, getQty are free
  let totalQuantity = 0;
  for (const { item, quantity } of sortedItems) {
    totalQuantity += quantity;
  }

  // Calculate how many free items we get
  const sets = Math.floor(totalQuantity / (buyQty + getQty));
  const freeItemsCount = sets * getQty;

  // Apply discount to cheapest items
  let remainingFree = freeItemsCount;
  for (const { item, quantity } of sortedItems) {
    if (remainingFree <= 0) break;
    
    const itemPrice = item.price || 0;
    const freeFromThisItem = Math.min(remainingFree, quantity);
    const discount = itemPrice * freeFromThisItem;
    
    totalDiscount += discount;
    if (freeFromThisItem > 0) {
      appliedItems.push(item.id);
    }
    remainingFree -= freeFromThisItem;
  }

  return { discountAmount: totalDiscount, appliedToItems: appliedItems };
};

/**
 * Calculate minimum order discount
 */
const calculateMinOrderDiscount = (
  subtotal: number,
  offer: CafeOffer
): number => {
  if (offer.offer_type !== 'min_order' || !offer.min_order_amount) {
    return 0;
  }

  if (subtotal < offer.min_order_amount) {
    return 0; // Order doesn't meet minimum
  }

  if (offer.discount_type === 'percentage') {
    return (subtotal * offer.discount_value) / 100;
  } else {
    return Math.min(offer.discount_value, subtotal);
  }
};

/**
 * Main function to calculate all applicable discounts for a cart
 */
export const calculateCartDiscounts = (
  cart: { [key: string]: CartItem },
  offers: CafeOffer[],
  menuItems: any[] = [],
  isTableOrder: boolean = false // Whether this is a table order (uses table_order_price)
): OfferCalculationResult => {
  // Calculate original total - use table_order_price if this is a table order
  const originalTotal = Object.values(cart).reduce(
    (total, { item, quantity }) => {
      const itemPrice = isTableOrder && item.table_order_price != null 
        ? item.table_order_price 
        : (item.price || 0);
      return total + (itemPrice * quantity);
    },
    0
  );

  if (offers.length === 0 || originalTotal === 0) {
    return {
      originalTotal,
      discountAmount: 0,
      finalTotal: originalTotal,
      appliedOffers: []
    };
  }

  // Filter offers by menu_type
  const applicableOffers = offers.filter(offer => {
    if (!offer.menu_type || offer.menu_type === 'both') {
      return true; // Apply to both menus
    }
    if (offer.menu_type === 'regular' && !isTableOrder) {
      return true; // Regular menu offer for regular order
    }
    if (offer.menu_type === 'table' && isTableOrder) {
      return true; // Table menu offer for table order
    }
    return false; // Offer doesn't match current menu type
  });

  // Sort offers by priority (highest first)
  const sortedOffers = [...applicableOffers].sort((a, b) => (b.priority || 0) - (a.priority || 0));

  let totalDiscount = 0;
  const appliedOffers: AppliedOffer[] = [];
  const itemsWithDiscount = new Set<string>(); // Track items that already got a discount

  // Process offers in priority order
  for (const offer of sortedOffers) {
    let offerDiscount = 0;
    const appliedToItems: string[] = [];

    switch (offer.offer_type) {
      case 'bogo':
        // BOGO offers
        const bogoResult = calculateBOGODiscount(cart, offer, menuItems);
        offerDiscount = bogoResult.discountAmount;
        appliedToItems.push(...bogoResult.appliedToItems);
        break;

      case 'min_order':
        // Minimum order discount (applied to entire order)
        const subtotalAfterOtherDiscounts = originalTotal - totalDiscount;
        offerDiscount = calculateMinOrderDiscount(subtotalAfterOtherDiscounts, offer);
        // Min order applies to all items conceptually
        appliedToItems.push(...Object.keys(cart));
        break;

      case 'flat_item':
      case 'flat_category':
      case 'combination':
        // Flat discounts on items/categories
        for (const [itemId, { item, quantity }] of Object.entries(cart)) {
          // Skip if item already got a discount from a higher priority offer
          if (itemsWithDiscount.has(itemId)) continue;

          if (isItemCoveredByOffer(item, offer)) {
            const itemDiscount = calculateItemDiscount(item, quantity, offer);
            offerDiscount += itemDiscount;
            appliedToItems.push(itemId);
            itemsWithDiscount.add(itemId);
          }
        }
        break;

      default:
        break;
    }

    // Only apply if discount > 0
    if (offerDiscount > 0) {
      totalDiscount += offerDiscount;
      appliedOffers.push({
        offer,
        discountAmount: offerDiscount,
        appliedToItems
      });
    }
  }

  const finalTotal = Math.max(0, originalTotal - totalDiscount);

  return {
    originalTotal,
    discountAmount: totalDiscount,
    finalTotal,
    appliedOffers
  };
};

/**
 * Get the discount amount for display in cart
 */
export const getCartDiscountAmount = (
  cart: { [key: string]: CartItem },
  offers: CafeOffer[],
  menuItems: any[] = []
): number => {
  const result = calculateCartDiscounts(cart, offers, menuItems);
  return result.discountAmount;
};



