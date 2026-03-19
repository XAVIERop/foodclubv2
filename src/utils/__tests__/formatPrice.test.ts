/**
 * Tests for formatPrice utility function
 * This is a simple example to learn Vitest
 */

import { describe, it, expect } from 'vitest';
import { formatPrice } from '../formatPrice';

describe('formatPrice', () => {
  it('should format price in INR currency', () => {
    const result = formatPrice(100);
    expect(result).toBe('₹100.00');
  });

  it('should format decimal prices correctly', () => {
    expect(formatPrice(50.5)).toBe('₹50.50');
    expect(formatPrice(99.99)).toBe('₹99.99');
    expect(formatPrice(123.456)).toBe('₹123.46'); // Rounds to 2 decimals
  });

  it('should handle zero', () => {
    expect(formatPrice(0)).toBe('₹0.00');
  });

  it('should handle large numbers with Indian number formatting', () => {
    expect(formatPrice(1000)).toBe('₹1,000.00');
    expect(formatPrice(100000)).toBe('₹1,00,000.00');
    expect(formatPrice(1000000)).toBe('₹10,00,000.00');
  });

  it('should handle negative numbers', () => {
    expect(formatPrice(-100)).toBe('-₹100.00');
    expect(formatPrice(-50.5)).toBe('-₹50.50');
  });

  it('should format small amounts', () => {
    expect(formatPrice(1)).toBe('₹1.00');
    expect(formatPrice(0.5)).toBe('₹0.50');
  });
});









