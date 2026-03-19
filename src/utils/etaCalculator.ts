/**
 * Dynamic ETA Calculator
 * Calculates estimated delivery/ready time based on:
 * - Maximum preparation time of items in cart
 * - Order type (delivery, takeaway, dine-in)
 * - Delivery distance (for off-campus delivery)
 * - Peak hour adjustment
 */

interface CartItemForETA {
  item: {
    preparation_time?: number;
    [key: string]: any;
  };
  quantity: number;
}

interface ETAParams {
  cartItems: CartItemForETA[];
  orderType: 'delivery' | 'takeaway' | 'dine_in' | 'table_order';
  isOffCampus?: boolean;
  deliveryDistanceKm?: number | null;
}

interface ETAResult {
  totalMinutes: number;
  prepTimeMinutes: number;
  deliveryTimeMinutes: number;
  peakSurgeMinutes: number;
  estimatedDelivery: Date;
  displayText: string;
}

/**
 * Check if current time is during peak hours
 * Peak hours: Lunch (12-2 PM), Dinner (7-9 PM IST)
 */
const isPeakHour = (): boolean => {
  const now = new Date();
  // Convert to IST (UTC+5:30)
  const istOffset = 5.5 * 60; // minutes
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istMinutes = utcMinutes + istOffset;
  const istHour = Math.floor((istMinutes % (24 * 60)) / 60);

  return (
    (istHour >= 12 && istHour < 14) || // Lunch: 12-2 PM
    (istHour >= 19 && istHour < 21)     // Dinner: 7-9 PM
  );
};

/**
 * Calculate dynamic ETA for an order
 */
export const calculateETA = ({
  cartItems,
  orderType,
  isOffCampus = false,
  deliveryDistanceKm = null,
}: ETAParams): ETAResult => {
  // 1. Calculate max preparation time from cart items
  // Each menu item has a preparation_time in minutes
  // Use the maximum since the kitchen prepares items in parallel
  let maxPrepTime = 0;
  for (const cartItem of cartItems) {
    const itemPrepTime = cartItem.item?.preparation_time || 15; // Default 15 min if not set
    // For large quantities (>3), add a small buffer per extra item
    const quantityBuffer = cartItem.quantity > 3 ? (cartItem.quantity - 3) * 2 : 0;
    const totalItemTime = itemPrepTime + quantityBuffer;
    if (totalItemTime > maxPrepTime) {
      maxPrepTime = totalItemTime;
    }
  }

  // Ensure minimum prep time of 10 minutes
  const prepTimeMinutes = Math.max(10, maxPrepTime);

  // 2. Calculate delivery time based on order type
  let deliveryTimeMinutes = 0;
  if (orderType === 'delivery') {
    if (isOffCampus && deliveryDistanceKm && deliveryDistanceKm > 0) {
      // Off-campus: ~4 min per km, minimum 10 minutes
      deliveryTimeMinutes = Math.max(10, Math.ceil(deliveryDistanceKm * 4));
    } else {
      // On-campus delivery: flat 10 minutes for walking
      deliveryTimeMinutes = 10;
    }
  }
  // Takeaway / dine_in / table_order: no delivery time

  // 3. Peak hour surge
  const peakSurgeMinutes = isPeakHour() ? 5 : 0;

  // 4. Calculate total
  const totalMinutes = prepTimeMinutes + deliveryTimeMinutes + peakSurgeMinutes;

  // 5. Calculate estimated delivery time
  const estimatedDelivery = new Date(Date.now() + totalMinutes * 60 * 1000);

  // 6. Build display text
  let displayText = '';
  if (orderType === 'delivery') {
    displayText = `~${totalMinutes} min delivery`;
  } else if (orderType === 'takeaway') {
    displayText = `~${totalMinutes} min to pick up`;
  } else {
    displayText = `~${totalMinutes} min to prepare`;
  }

  return {
    totalMinutes,
    prepTimeMinutes,
    deliveryTimeMinutes,
    peakSurgeMinutes,
    estimatedDelivery,
    displayText,
  };
};

/**
 * Format ETA as a user-friendly string
 * e.g. "20-25 min" or "35-40 min"
 */
export const formatETARange = (totalMinutes: number): string => {
  // Show a range: ±5 minutes
  const lower = Math.max(5, totalMinutes - 5);
  const upper = totalMinutes + 5;
  return `${lower}-${upper} min`;
};

