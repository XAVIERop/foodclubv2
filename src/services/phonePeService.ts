/**
 * PhonePe Payment Gateway Service
 * Handles payment initiation, verification, and refunds via PhonePe Business API
 * 
 * Documentation: https://developer.phonepe.com/
 * 
 * Status: 🟡 In Preparation - Structure ready, awaiting API credentials
 * 
 * Note: For security, payment initiation and signature generation are handled
 * by Supabase Edge Functions. This service acts as a client wrapper.
 */

import { PaymentTransaction, PaymentGatewayResponse, PaymentLinkResponse } from '@/types/payment';
import { supabase } from '@/integrations/supabase/client';

interface PhonePeConfig {
  merchantId: string;
  environment: 'sandbox' | 'production';
  redirectUrl: string;
  webhookUrl: string;
}

interface InitiatePaymentRequest {
  orderId: string;
  amount: number; // Amount in paise (e.g., 10000 = ₹100.00)
  customerPhone: string;
  customerName?: string;
  customerEmail?: string;
  redirectUrl?: string;
  metadata?: Record<string, any>;
}

interface VerifyPaymentRequest {
  transactionId: string;
  merchantTransactionId: string;
}

interface RefundRequest {
  transactionId: string;
  merchantTransactionId: string;
  amount: number; // Amount in paise
  refundReason?: string;
}

interface PhonePeResponse {
  success: boolean;
  code: string;
  message: string;
  data?: any;
}

class PhonePeService {
  private config: PhonePeConfig | null = null;

  constructor() {
    this.initializeConfig();
  }

  /**
   * Initialize PhonePe configuration from environment variables
   */
  private initializeConfig(): void {
    const merchantId = import.meta.env.VITE_PHONEPE_MERCHANT_ID;
    const environment = (import.meta.env.VITE_PHONEPE_ENV || 'sandbox') as 'sandbox' | 'production';
    const redirectUrl = import.meta.env.VITE_PHONEPE_REDIRECT_URL || '';
    const webhookUrl = import.meta.env.VITE_PHONEPE_WEBHOOK_URL || '';

    if (!merchantId) {
      console.warn('⚠️ [PhonePe] Configuration incomplete. VITE_PHONEPE_MERCHANT_ID is missing.');
      return;
    }

    this.config = {
      merchantId,
      environment,
      redirectUrl,
      webhookUrl
    };

    console.log('✅ [PhonePe] Service initialized', {
      environment,
      merchantId: merchantId.substring(0, 4) + '...', // Log partial ID for security
      hasRedirectUrl: !!redirectUrl,
      hasWebhookUrl: !!webhookUrl
    });
  }

  /**
   * Check if PhonePe service is properly configured
   */
  public isConfigured(): boolean {
    return this.config !== null;
  }

  /**
   * Note: Signature generation is handled by Supabase Edge Functions for security.
   * The salt key should never be exposed to the frontend.
   */

  /**
   * Initiate a payment transaction
   * Calls Supabase Edge Function which handles PhonePe API communication securely
   */
  async initiatePayment(request: InitiatePaymentRequest): Promise<PaymentLinkResponse> {
    console.log('📱 [PhonePe] Initiating payment via Edge Function:', {
      orderId: request.orderId,
      amount: request.amount
    });

    try {
      // Call Supabase Edge Function to initiate payment
      // The Edge Function will handle PhonePe API calls and signature generation
      const { data, error } = await supabase.functions.invoke('phonepe-initiate-payment', {
        body: {
          orderId: request.orderId,
          amount: request.amount, // Amount in paise
          customerPhone: request.customerPhone,
          customerName: request.customerName,
          customerEmail: request.customerEmail,
          redirectUrl: request.redirectUrl || this.config?.redirectUrl,
          metadata: request.metadata
        }
      });

      if (error) {
        console.error('❌ [PhonePe] Edge Function error:', error);
        throw new Error(error.message || 'Failed to initiate payment');
      }

      if (!data || !data.success) {
        console.error('❌ [PhonePe] Payment initiation failed:', data);
        throw new Error(data?.error || 'Failed to initiate payment');
      }

      console.log('✅ [PhonePe] Payment initiated successfully:', {
        transactionId: data.transaction_id,
        paymentUrl: data.payment_url?.substring(0, 50) + '...'
      });

      return {
        payment_url: data.payment_url,
        transaction_id: data.transaction_id,
        expires_at: data.expires_at || new Date(Date.now() + 30 * 60 * 1000).toISOString()
      };

    } catch (error) {
      console.error('❌ [PhonePe] Payment initiation error:', error);
      throw error;
    }
  }

  /**
   * Check payment status
   * Calls Supabase Edge Function to check payment status (fallback if webhook fails)
   */
  async checkPaymentStatus(merchantTransactionId: string): Promise<PaymentGatewayResponse> {
    console.log('📱 [PhonePe] Checking payment status:', merchantTransactionId);

    try {
      const { data, error } = await supabase.functions.invoke('phonepe-check-status', {
        body: {
          merchantTransactionId
        }
      });

      if (error) {
        console.error('❌ [PhonePe] Status check error:', error);
        return {
          success: false,
          error: {
            code: 'STATUS_CHECK_ERROR',
            message: error.message || 'Failed to check payment status'
          }
        };
      }

      if (!data || !data.success) {
        return {
          success: false,
          error: {
            code: data?.code || 'STATUS_CHECK_FAILED',
            message: data?.message || 'Failed to check payment status'
          }
        };
      }

      console.log('✅ [PhonePe] Payment status retrieved:', {
        merchantTransactionId,
        status: data.status
      });

      return {
        success: data.status === 'success',
        transaction_id: data.transaction_id,
        order_id: merchantTransactionId,
        status: data.status,
        raw_response: data
      };

    } catch (error) {
      console.error('❌ [PhonePe] Status check error:', error);
      return {
        success: false,
        error: {
          code: 'STATUS_CHECK_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Initiate a refund
   * Calls Supabase Edge Function to handle refund securely
   */
  async initiateRefund(request: RefundRequest): Promise<PaymentGatewayResponse> {
    console.log('📱 [PhonePe] Initiating refund:', {
      transactionId: request.transactionId,
      amount: request.amount
    });

    try {
      const { data, error } = await supabase.functions.invoke('phonepe-refund', {
        body: {
          transactionId: request.transactionId,
          merchantTransactionId: request.merchantTransactionId,
          amount: request.amount,
          refundReason: request.refundReason
        }
      });

      if (error) {
        console.error('❌ [PhonePe] Refund initiation error:', error);
        return {
          success: false,
          error: {
            code: 'REFUND_ERROR',
            message: error.message || 'Failed to initiate refund'
          }
        };
      }

      if (!data || !data.success) {
        return {
          success: false,
          error: {
            code: data?.code || 'REFUND_FAILED',
            message: data?.message || 'Failed to initiate refund'
          }
        };
      }

      console.log('✅ [PhonePe] Refund initiated successfully:', data.transaction_id);

      return {
        success: true,
        transaction_id: data.transaction_id,
        raw_response: data
      };

    } catch (error) {
      console.error('❌ [PhonePe] Refund initiation error:', error);
      return {
        success: false,
        error: {
          code: 'REFUND_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Verify payment from webhook payload
   * This is called by the webhook handler to verify payment status
   */
  verifyPaymentFromWebhook(webhookPayload: any): PaymentGatewayResponse {
    if (!this.config) {
      return {
        success: false,
        error: {
          code: 'NOT_CONFIGURED',
          message: 'PhonePe service not configured'
        }
      };
    }

    try {
      const transactionStatus = webhookPayload.code || webhookPayload.data?.state;
      const transactionId = webhookPayload.data?.transactionId;
      const merchantTransactionId = webhookPayload.data?.merchantTransactionId;
      const amount = webhookPayload.data?.amount;

      // Map PhonePe status codes
      const statusMap: Record<string, 'success' | 'failed' | 'pending' | 'processing'> = {
        'PAYMENT_SUCCESS': 'success',
        'PAYMENT_ERROR': 'failed',
        'PAYMENT_PENDING': 'pending',
        'PAYMENT_AUTHORIZED': 'processing'
      };

      const paymentStatus = statusMap[transactionStatus] || 'pending';
      const isSuccess = paymentStatus === 'success';

      console.log('📱 [PhonePe] Webhook verification:', {
        merchantTransactionId,
        status: paymentStatus,
        transactionId,
        amount
      });

      return {
        success: isSuccess,
        transaction_id: transactionId,
        order_id: merchantTransactionId,
        amount: amount ? amount / 100 : undefined, // Convert from paise to rupees
        status: paymentStatus,
        raw_response: webhookPayload
      };

    } catch (error) {
      console.error('❌ [PhonePe] Webhook verification error:', error);
      return {
        success: false,
        error: {
          code: 'VERIFICATION_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

// Export singleton instance
export const phonePeService = new PhonePeService();

// Export class for testing
export { PhonePeService };

