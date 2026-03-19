// Basic Order System Constants (No Rewards, No Taxes)
export const ORDER_CONSTANTS = {
  // Minimum order amount
  MINIMUM_ORDER_AMOUNT: 89,
  
  // Note: Delivery charges should come from cafe.delivery_charge or location_scope defaults
  // Default fallback values (only used if cafe data is unavailable):
  // GHS cafes: ₹10, Off-campus cafes: ₹25
  // These should be configured in the database, not hardcoded here
} as const;
