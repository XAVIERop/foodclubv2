/**
 * Tests for order number generator utility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  isValidDailyOrderNumber, 
  getCafePrefixFromOrderNumber, 
  getOrderSequenceNumber 
} from '../orderNumberGenerator';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: vi.fn(),
  },
}));

describe('Order Number Utilities', () => {
  describe('isValidDailyOrderNumber', () => {
    it('should validate correct daily order number format', () => {
      expect(isValidDailyOrderNumber('CHA000001')).toBe(true);
      expect(isValidDailyOrderNumber('BAN000123')).toBe(true);
      expect(isValidDailyOrderNumber('MUN000456')).toBe(true);
    });

    it('should reject invalid formats', () => {
      expect(isValidDailyOrderNumber('CHA00001')).toBe(false); // 5 digits instead of 6
      expect(isValidDailyOrderNumber('CHA0000001')).toBe(false); // 7 digits instead of 6
      expect(isValidDailyOrderNumber('ch000001')).toBe(false); // lowercase
      expect(isValidDailyOrderNumber('CHA-000001')).toBe(false); // has dash
      expect(isValidDailyOrderNumber('LEGACY-123')).toBe(false); // legacy format
    });
  });

  describe('getCafePrefixFromOrderNumber', () => {
    it('should extract cafe prefix from valid order number', () => {
      expect(getCafePrefixFromOrderNumber('CHA000001')).toBe('CHA');
      expect(getCafePrefixFromOrderNumber('BAN000123')).toBe('BAN');
      expect(getCafePrefixFromOrderNumber('MUN000456')).toBe('MUN');
    });

    it('should return UNK for invalid format', () => {
      expect(getCafePrefixFromOrderNumber('LEGACY-123')).toBe('UNK');
      expect(getCafePrefixFromOrderNumber('invalid')).toBe('UNK');
    });
  });

  describe('getOrderSequenceNumber', () => {
    it('should extract sequence number from valid order number', () => {
      expect(getOrderSequenceNumber('CHA000001')).toBe(1);
      expect(getOrderSequenceNumber('CHA000123')).toBe(123);
      expect(getOrderSequenceNumber('CHA000999')).toBe(999);
    });

    it('should return 0 for invalid format', () => {
      expect(getOrderSequenceNumber('LEGACY-123')).toBe(0);
      expect(getOrderSequenceNumber('invalid')).toBe(0);
    });
  });
});

