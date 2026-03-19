/**
 * Utility functions for GST (Goods and Services Tax) calculations and checks
 */

/**
 * Check if a cafe should show GST (CGST/SGST)
 * Uses the database enable_gst flag if provided
 * Table orders (QR dine-in) are excluded since GST is not charged on them
 */
export function shouldShowGST(cafeName?: string | null, enableGst?: boolean | null, orderType?: string | null): boolean {
  // Table QR orders don't include GST in their total — never show GST for them
  if (orderType === 'table_order') return false;
  
  // GST is ONLY applied if the cafe has enable_gst = true in the database
  // No hardcoded name matching — cafe must explicitly opt-in via database flag
  return enableGst === true;
}

/**
 * Calculate GST amounts from a base amount
 * Uses custom gst_rate if provided, otherwise defaults to 5% (2.5% CGST + 2.5% SGST)
 * GST is a composite supply — delivery charge is part of the taxable base
 */
export function calculateGST(
  baseAmount: number,
  gstRate?: number | null,
  deliveryCharge?: number
): { cgst: number; sgst: number; totalTax: number } {
  const rate = gstRate || 5.0; // Default 5% total GST
  const halfRate = rate / 2 / 100; // Split into CGST and SGST
  
  // GST base = food amount + delivery charge (composite supply)
  const taxableAmount = baseAmount + (deliveryCharge || 0);
  
  const cgst = taxableAmount * halfRate;
  const sgst = taxableAmount * halfRate;
  const totalTax = cgst + sgst;
  
  return {
    cgst: Math.round(cgst * 100) / 100,
    sgst: Math.round(sgst * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
  };
}

/**
 * Calculate GST from order data
 * Uses original_total_amount if available, otherwise calculates from items
 * Includes delivery charge in the taxable base (composite supply)
 */
export function calculateGSTFromOrder(
  order: {
    original_total_amount?: number | null;
    order_items?: Array<{ total_price: number }>;
    total_amount?: number;
    order_type?: string | null;
  },
  cafeName?: string | null,
  enableGst?: boolean | null,
  gstRate?: number | null,
  deliveryCharge?: number
): { cgst: number; sgst: number; totalTax: number } {
  if (!shouldShowGST(cafeName, enableGst, order.order_type)) {
    return { cgst: 0, sgst: 0, totalTax: 0 };
  }
  
  // Use original_total_amount if available (before discounts)
  let originalTotal = order.original_total_amount || 0;
  
  // If not available, calculate from order items
  if (originalTotal === 0 && order.order_items) {
    originalTotal = order.order_items.reduce((sum, item) => sum + (item.total_price || 0), 0);
  }
  
  // Fallback to total_amount if nothing else available
  if (originalTotal === 0) {
    originalTotal = order.total_amount || 0;
  }
  
  return calculateGST(originalTotal, gstRate, deliveryCharge);
}
