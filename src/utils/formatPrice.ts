/**
 * Format price in Indian Rupees
 * @param amount - The amount to format
 * @returns Formatted price string (e.g., "₹100.00")
 */
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
}









