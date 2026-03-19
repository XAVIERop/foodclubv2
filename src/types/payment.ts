/**
 * Payment Types
 * TypeScript interfaces for payment transactions and related entities
 */

// Payment status types
export type PaymentStatus = 
  | 'pending' 
  | 'processing' 
  | 'success' 
  | 'failed' 
  | 'cancelled' 
  | 'refunded' 
  | 'partially_refunded';

// Payment method types
export type PaymentMethod = 
  | 'phonepe' 
  | 'razorpay' 
  | 'payu' 
  | 'cashfree' 
  | 'cod' 
  | 'wallet' 
  | 'upi' 
  | 'card' 
  | 'netbanking';

// Payment gateway types
export type PaymentGateway = 
  | 'phonepe' 
  | 'razorpay' 
  | 'payu' 
  | 'cashfree' 
  | 'other';

// Order payment status
export type OrderPaymentStatus = 
  | 'pending' 
  | 'paid' 
  | 'failed' 
  | 'refunded';

/**
 * Payment Transaction Interface
 * Represents a payment transaction in the database
 */
export interface PaymentTransaction {
  id: string;
  order_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_method: PaymentMethod;
  gateway: PaymentGateway | null;
  gateway_transaction_id: string | null;
  gateway_order_id: string | null;
  gateway_response: Record<string, any> | null;
  status: PaymentStatus;
  failure_reason: string | null;
  failure_code: string | null;
  refund_amount: number;
  refund_transaction_id: string | null;
  refund_reason: string | null;
  refunded_at: string | null;
  metadata: Record<string, any> | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  expires_at: string | null;
}

/**
 * Create Payment Transaction Input
 * Data needed to create a new payment transaction
 */
export interface CreatePaymentTransactionInput {
  order_id: string;
  user_id: string;
  amount: number;
  currency?: string;
  payment_method: PaymentMethod;
  gateway: PaymentGateway;
  gateway_order_id?: string;
  metadata?: Record<string, any>;
  notes?: string;
  expires_at?: string;
}

/**
 * Update Payment Status Input
 * Data needed to update payment status (from webhook)
 */
export interface UpdatePaymentStatusInput {
  transaction_id: string;
  status: PaymentStatus;
  gateway_transaction_id?: string;
  gateway_response?: Record<string, any>;
  failure_reason?: string;
  failure_code?: string;
}

/**
 * Create Refund Input
 * Data needed to create a refund
 */
export interface CreateRefundInput {
  transaction_id: string;
  refund_amount: number;
  refund_transaction_id: string;
  refund_reason?: string;
}

/**
 * Payment Gateway Response
 * Generic structure for payment gateway responses
 */
export interface PaymentGatewayResponse {
  success: boolean;
  transaction_id?: string;
  order_id?: string;
  amount?: number;
  status?: PaymentStatus;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
  raw_response?: Record<string, any>;
}

/**
 * Payment Link Response
 * Response when creating a payment link (for redirect-based payments)
 */
export interface PaymentLinkResponse {
  payment_url: string;
  transaction_id: string;
  expires_at: string;
}

/**
 * Webhook Payload
 * Structure for payment gateway webhooks
 */
export interface PaymentWebhookPayload {
  event: string; // 'payment.success', 'payment.failed', 'payment.refunded', etc.
  transaction_id: string;
  order_id?: string;
  amount: number;
  status: PaymentStatus;
  timestamp: string;
  signature?: string; // For webhook verification
  data: Record<string, any>;
}









