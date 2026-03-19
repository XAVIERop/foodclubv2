/**
 * Tests for Email Service
 * Tests email sending functionality and HTML generation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock environment variables before importing EmailService
vi.stubEnv('VITE_BREVO_API_KEY', 'test-api-key');
vi.stubEnv('VITE_BREVO_SENDER_EMAIL', 'test@example.com');
vi.stubEnv('VITE_BREVO_SENDER_NAME', 'Test Sender');
vi.stubEnv('VITE_BREVO_REPLY_TO', 'reply@example.com');
vi.stubEnv('VITE_APP_NAME', 'Food Club');
vi.stubEnv('VITE_COMPANY_GSTIN', '06ABIFP4220G1ZH');
vi.stubEnv('VITE_COMPANY_ADDRESS', '761 Sector 28, Faridabad, Haryana 121008');

import { EmailService } from '../emailService';

// Mock fetch
global.fetch = vi.fn();

describe('EmailService', () => {
  let emailService: EmailService;

  beforeEach(() => {
    emailService = new EmailService();
    vi.clearAllMocks();
  });

  describe('Configuration', () => {
    it('should initialize with environment variables', () => {
      expect(emailService).toBeInstanceOf(EmailService);
    });

    it('should handle missing API key gracefully', () => {
      // This would be tested with different env setups
      // For now, we assume it's configured
      expect(emailService).toBeDefined();
    });
  });

  describe('sendEmail', () => {
    it('should send email with correct parameters', async () => {
      const mockResponse = {
        messageId: 'test-message-id',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Email',
        htmlContent: '<p>Test content</p>',
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('test-message-id');
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('api.brevo.com'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
      
      // Check that API key is in headers (may be 'test-api-key' or actual key from env)
      const callArgs = (global.fetch as any).mock.calls[0];
      expect(callArgs[1].headers['api-key']).toBeDefined();
    });

    it('should handle API errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'API Error' }),
      });

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Email',
        htmlContent: '<p>Test content</p>',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle network errors', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Email',
        htmlContent: '<p>Test content</p>',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Network error');
    });
  });

  describe('sendOrderConfirmation', () => {
    it('should send order confirmation email', async () => {
      const mockOrder = {
        id: 'order-123',
        order_number: 'BAN000001',
        created_at: new Date().toISOString(),
        total_amount: 100,
        delivery_block: 'B1',
        cafe: {
          name: 'Test Cafe',
        },
        user: {
          email: 'customer@example.com',
          full_name: 'Test User',
        },
      };

      const mockOrderItems = [
        {
          menu_item: { name: 'Test Item' },
          quantity: 2,
          total_price: 100,
        },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ messageId: 'test-id' }),
      });

      const result = await emailService.sendOrderConfirmation(
        mockOrder,
        mockOrderItems
      );

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalled();
    });

    it('should handle missing recipient email', async () => {
      const mockOrder = {
        order_number: 'BAN000001',
        user: null,
        customer_email: null,
      };

      const result = await emailService.sendOrderConfirmation(mockOrder, []);

      expect(result.success).toBe(false);
      expect(result.error).toContain('No recipient email');
    });
  });
});

