/**
 * Razorpay Payment Gateway Service
 * Handles payment initiation, verification, and refunds via Razorpay API
 * 
 * Documentation: https://razorpay.com/docs/
 * 
 * Note: For security, order creation and webhook verification are handled
 * by Supabase Edge Functions. This service acts as a client wrapper.
 */

import { PaymentGatewayResponse, PaymentLinkResponse } from '@/types/payment';
import { supabase } from '@/integrations/supabase/client';

interface RazorpayConfig {
  keyId: string;
  environment: 'sandbox' | 'production';
}

interface InitiatePaymentRequest {
  orderId: string; // Our order ID (can be 'pending' for orders not yet created)
  amount: number; // Amount in rupees (e.g., 100.00)
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  redirectUrl?: string;
  metadata?: Record<string, any>;
  onSuccess?: (paymentResponse: any) => void | Promise<void>; // Callback when payment succeeds
  onFailure?: () => void; // Callback when payment fails
  onDismiss?: () => void; // Callback when user closes the dialog (not a failure)
}

interface VerifyPaymentRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  orderId: string; // Our order ID
}

interface RefundRequest {
  paymentId: string; // Razorpay payment ID
  amount?: number; // Amount in rupees (optional, for partial refund)
  refundReason?: string;
}

class RazorpayService {
  private config: RazorpayConfig | null = null;
  private razorpayScriptLoaded: boolean = false;

  constructor() {
    this.initializeConfig();
  }

  /**
   * Initialize Razorpay configuration from environment variables
   */
  private initializeConfig(): void {
    const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
    const environment = (import.meta.env.VITE_RAZORPAY_ENV || 'sandbox') as 'sandbox' | 'production';

    if (!keyId) {
      console.warn('⚠️ [Razorpay] Configuration incomplete. VITE_RAZORPAY_KEY_ID is missing.');
      return;
    }

    this.config = {
      keyId,
      environment,
    };

    console.log('✅ [Razorpay] Service initialized', {
      environment,
      keyId: keyId.substring(0, 8) + '...', // Log partial key for security
    });
  }

  /**
   * Check if Razorpay service is properly configured
   */
  public isConfigured(): boolean {
    return this.config !== null;
  }

  /**
   * Load Razorpay checkout script dynamically
   */
  private async loadRazorpayScript(): Promise<void> {
    if (this.razorpayScriptLoaded) {
      return;
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => {
        this.razorpayScriptLoaded = true;
        console.log('✅ [Razorpay] Checkout script loaded');
        resolve();
      };
      script.onerror = () => {
        console.error('❌ [Razorpay] Failed to load checkout script');
        reject(new Error('Failed to load Razorpay checkout script'));
      };
      document.body.appendChild(script);
    });
  }

  /**
   * Create Razorpay order on backend (via Edge Function)
   * This creates an order in Razorpay's system
   */
  private async createRazorpayOrder(request: InitiatePaymentRequest): Promise<{
    razorpayOrderId: string;
    amount: number;
  }> {
    console.log('💳 [Razorpay] Creating order via Edge Function:', {
      orderId: request.orderId,
      amount: request.amount
    });

    try {
      const { data, error } = await supabase.functions.invoke('razorpay-create-order', {
        body: {
          orderId: request.orderId,
          amount: Math.round(request.amount * 100), // Convert to paise (Math.round to avoid floating point issues)
          customerName: request.customerName,
          customerEmail: request.customerEmail,
          customerPhone: request.customerPhone,
          metadata: request.metadata
        }
      });

      if (error) {
        console.error('❌ [Razorpay] Edge Function error:', error);
        const errorMessage = error.message || 'Failed to create Razorpay order';
        
        // Provide more specific error messages
        if (errorMessage.includes('not configured') || errorMessage.includes('Missing required')) {
          throw new Error('Razorpay is not properly configured. Please contact support at +91 96258 51220.');
        } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
          throw new Error('Network error. Please check your connection and try again.');
        } else {
          throw new Error(`Payment setup failed: ${errorMessage}`);
        }
      }

      if (!data || !data.success) {
        console.error('❌ [Razorpay] Order creation failed:', data);
        const errorMsg = data?.error || 'Failed to create Razorpay order';
        
        // Provide more specific error messages
        if (errorMsg.includes('credentials') || errorMsg.includes('authentication')) {
          throw new Error('Razorpay authentication failed. Please contact support at +91 96258 51220.');
        } else {
          throw new Error(`Payment setup failed: ${errorMsg}`);
        }
      }

      console.log('✅ [Razorpay] Order created successfully:', {
        razorpayOrderId: data.razorpay_order_id
      });

      return {
        razorpayOrderId: data.razorpay_order_id,
        amount: request.amount
      };

    } catch (error) {
      console.error('❌ [Razorpay] Order creation error:', error);
      throw error;
    }
  }

  /**
   * Initiate a payment transaction
   * Creates Razorpay order and opens checkout
   */
  async initiatePayment(request: InitiatePaymentRequest): Promise<PaymentLinkResponse> {
    console.log('💳 [Razorpay] Initiating payment:', {
      orderId: request.orderId,
      amount: request.amount
    });

    try {
      // Load Razorpay script if not already loaded
      await this.loadRazorpayScript();

      if (!this.config) {
        throw new Error('Razorpay not configured');
      }

      // Create Razorpay order on backend
      const { razorpayOrderId, amount } = await this.createRazorpayOrder(request);

      // Get Razorpay instance from window
      const Razorpay = (window as any).Razorpay;
      if (!Razorpay) {
        throw new Error('Razorpay SDK not loaded');
      }

      // Create payment transaction record in our database
      const { data: transactionData, error: transactionError } = await supabase
        .from('payment_transactions')
        .insert({
          order_id: request.orderId,
          amount: amount,
          currency: 'INR',
          payment_method: 'razorpay',
          gateway: 'razorpay',
          gateway_order_id: razorpayOrderId,
          status: 'pending',
          expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 minutes
        })
        .select('id')
        .single();

      if (transactionError) {
        console.error('❌ [Razorpay] Failed to create transaction record:', transactionError);
        // Continue anyway, webhook will create it
      }

      const transactionId = transactionData?.id || '';

      // Configure Razorpay checkout options
      const options = {
        key: this.config.keyId,
        amount: Math.round(amount * 100), // Amount in paise (rounded to avoid JS float precision issues)
        currency: 'INR',
        name: 'Food Club',
        description: `Order #${request.orderId}`,
        order_id: razorpayOrderId,
        handler: async (response: any) => {
          console.log('💳 [Razorpay] Payment response:', response);
          
          // Verify payment on backend
          try {
            await this.verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              orderId: request.orderId
            });

            // Call onSuccess callback if provided (for creating order after payment)
            if (request.onSuccess) {
              await request.onSuccess(response);
            } else {
              // Default behavior: redirect to success page
              const redirectUrl = request.redirectUrl || `${window.location.origin}/payment/callback?orderId=${request.orderId}&status=success`;
              window.location.href = redirectUrl;
            }
          } catch (error) {
            console.error('❌ [Razorpay] Payment verification failed:', error);
            
            // Call onFailure callback if provided
            if (request.onFailure) {
              request.onFailure();
            } else {
              // Default behavior: redirect to failure page
              window.location.href = `${window.location.origin}/payment/callback?orderId=${request.orderId}&status=failed&error=${encodeURIComponent(error instanceof Error ? error.message : 'Verification failed')}`;
            }
          }
        },
        prefill: {
          name: request.customerName || '',
          email: request.customerEmail || '',
          contact: request.customerPhone || ''
        },
        theme: {
          color: '#f97316' // Orange color matching your theme
        },
        modal: {
          ondismiss: () => {
            console.log('💳 [Razorpay] Payment modal dismissed by user');
            
            // Call onDismiss callback if provided (graceful close, NOT a failure)
            if (request.onDismiss) {
              request.onDismiss();
            } else if (request.onFailure) {
              // Fallback to onFailure only if no onDismiss handler
              request.onFailure();
            }
            // Do NOT redirect by default — let the user stay on the page
          }
        }
      };

      // Open Razorpay checkout
      const razorpay = new Razorpay(options);
      razorpay.open();

      // Return payment link response (for consistency with PhonePe)
      return {
        payment_url: '', // Razorpay opens modal, no URL needed
        transaction_id: transactionId,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
      };

    } catch (error) {
      console.error('❌ [Razorpay] Payment initiation error:', error);
      throw error;
    }
  }

  /**
   * Verify payment signature
   * Calls Edge Function to verify payment on backend
   */
  async verifyPayment(request: VerifyPaymentRequest): Promise<PaymentGatewayResponse> {
    console.log('💳 [Razorpay] Verifying payment:', {
      orderId: request.orderId,
      razorpayOrderId: request.razorpayOrderId
    });

    try {
      const { data, error } = await supabase.functions.invoke('razorpay-verify-payment', {
        body: {
          razorpayOrderId: request.razorpayOrderId,
          razorpayPaymentId: request.razorpayPaymentId,
          razorpaySignature: request.razorpaySignature,
          orderId: request.orderId
        }
      });

      if (error) {
        console.error('❌ [Razorpay] Verification error:', error);
        return {
          success: false,
          error: {
            code: 'VERIFICATION_ERROR',
            message: error.message || 'Failed to verify payment'
          }
        };
      }

      if (!data || !data.success) {
        return {
          success: false,
          error: {
            code: data?.code || 'VERIFICATION_FAILED',
            message: data?.error || 'Payment verification failed'
          }
        };
      }

      console.log('✅ [Razorpay] Payment verified successfully');

      return {
        success: true,
        transaction_id: data.transaction_id,
        order_id: request.orderId,
        status: 'success',
        raw_response: data
      };

    } catch (error) {
      console.error('❌ [Razorpay] Verification error:', error);
      return {
        success: false,
        error: {
          code: 'VERIFICATION_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Check payment status
   * Calls Edge Function to check payment status
   */
  async checkPaymentStatus(razorpayPaymentId: string): Promise<PaymentGatewayResponse> {
    console.log('💳 [Razorpay] Checking payment status:', razorpayPaymentId);

    try {
      const { data, error } = await supabase.functions.invoke('razorpay-check-status', {
        body: {
          razorpayPaymentId
        }
      });

      if (error) {
        console.error('❌ [Razorpay] Status check error:', error);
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
            message: data?.error || 'Failed to check payment status'
          }
        };
      }

      console.log('✅ [Razorpay] Payment status retrieved:', {
        razorpayPaymentId,
        status: data.status
      });

      return {
        success: data.status === 'success',
        transaction_id: data.transaction_id,
        status: data.status,
        raw_response: data
      };

    } catch (error) {
      console.error('❌ [Razorpay] Status check error:', error);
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
   * Calls Edge Function to handle refund securely
   */
  async initiateRefund(request: RefundRequest): Promise<PaymentGatewayResponse> {
    console.log('💳 [Razorpay] Initiating refund:', {
      paymentId: request.paymentId,
      amount: request.amount
    });

    try {
      const { data, error } = await supabase.functions.invoke('razorpay-refund', {
        body: {
          paymentId: request.paymentId,
          amount: request.amount ? request.amount * 100 : undefined, // Convert to paise
          refundReason: request.refundReason
        }
      });

      if (error) {
        console.error('❌ [Razorpay] Refund initiation error:', error);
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
            message: data?.error || 'Failed to initiate refund'
          }
        };
      }

      console.log('✅ [Razorpay] Refund initiated successfully:', data.refund_id);

      return {
        success: true,
        transaction_id: data.refund_id,
        raw_response: data
      };

    } catch (error) {
      console.error('❌ [Razorpay] Refund initiation error:', error);
      return {
        success: false,
        error: {
          code: 'REFUND_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

// Export singleton instance
export const razorpayService = new RazorpayService();

// Export class for testing
export { RazorpayService };


