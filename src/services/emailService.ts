/**
 * Email Service using Brevo API
 * Handles transactional emails (order confirmations, payment receipts, etc.)
 */

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  htmlContent: string;
  textContent?: string;
  replyTo?: string;
  tags?: string[];
  params?: Record<string, any>;
}

interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

class EmailService {
  private apiKey: string;
  private senderEmail: string;
  private senderName: string;
  private replyToEmail: string;
  private apiUrl = 'https://api.brevo.com/v3';

  constructor() {
    // Get API key from environment
    this.apiKey = import.meta.env.VITE_BREVO_API_KEY || '';
    
    // Sender configuration
    this.senderEmail = import.meta.env.VITE_BREVO_SENDER_EMAIL || 'support@mujfoodclub.in';
    this.senderName = import.meta.env.VITE_BREVO_SENDER_NAME || 'Food Club';
    this.replyToEmail = import.meta.env.VITE_BREVO_REPLY_TO || 'support@mujfoodclub.in';

    if (!this.apiKey) {
      console.warn('⚠️ Brevo API key not found. Email service will not work.');
    }
  }

  /**
   * Send a transactional email via Brevo API
   */
  async sendEmail(options: SendEmailOptions): Promise<EmailResult> {
    console.log('📧 [EMAIL SERVICE] sendEmail called:', {
      to: options.to,
      subject: options.subject,
      hasApiKey: !!this.apiKey,
      apiKeyLength: this.apiKey?.length || 0,
      senderEmail: this.senderEmail,
      senderName: this.senderName
    });

    if (!this.apiKey) {
      console.error('❌ [EMAIL SERVICE] Brevo API key not configured!');
      return {
        success: false,
        error: 'Brevo API key not configured'
      };
    }

    try {
      // Convert single email to array
      const recipients = Array.isArray(options.to) ? options.to : [options.to];
      console.log('📧 [EMAIL SERVICE] Recipients:', recipients);

      // Build request body - only include optional fields if they have values
      const requestBody: any = {
        sender: {
          name: this.senderName,
          email: this.senderEmail
        },
        to: recipients.map(email => ({ email })),
        replyTo: {
          email: options.replyTo || this.replyToEmail
        },
        subject: options.subject,
        htmlContent: options.htmlContent
      };

      // Only include textContent if provided
      if (options.textContent) {
        requestBody.textContent = options.textContent;
      } else {
        requestBody.textContent = this.htmlToText(options.htmlContent);
      }

      // Only include tags if provided and not empty
      if (options.tags && options.tags.length > 0) {
        requestBody.tags = options.tags;
      }

      // Only include params if provided and not empty
      if (options.params && Object.keys(options.params).length > 0) {
        requestBody.params = options.params;
      }

      console.log('📧 [EMAIL SERVICE] Sending request to Brevo API...');
      const response = await fetch(`${this.apiUrl}/smtp/email`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'api-key': this.apiKey
        },
        body: JSON.stringify(requestBody)
      });

      console.log('📧 [EMAIL SERVICE] Brevo API response status:', response.status, response.statusText);
      const data = await response.json();
      console.log('📧 [EMAIL SERVICE] Brevo API response data:', data);

      if (!response.ok) {
        console.error('❌ [EMAIL SERVICE] Brevo API Error:', data);
        return {
          success: false,
          error: data.message || `HTTP ${response.status}: ${response.statusText}`
        };
      }

      console.log('✅ [EMAIL SERVICE] Email sent successfully, messageId:', data.messageId);
      return {
        success: true,
        messageId: data.messageId
      };

    } catch (error: any) {
      console.error('❌ [EMAIL SERVICE] Email sending error:', error);
      console.error('❌ [EMAIL SERVICE] Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      return {
        success: false,
        error: error.message || 'Failed to send email'
      };
    }
  }

  /**
   * Send order confirmation email
   */
  async sendOrderConfirmation(order: any, orderItems: any[]): Promise<EmailResult> {
    const recipientEmail = order.user?.email || order.customer_email;
    
    console.log('📧 [EMAIL SERVICE] sendOrderConfirmation called:', {
      orderNumber: order.order_number,
      recipientEmail: recipientEmail,
      hasUser: !!order.user,
      userEmail: order.user?.email,
      customerEmail: order.customer_email,
      orderItemsCount: orderItems?.length || 0
    });

    if (!recipientEmail) {
      console.warn('⚠️ [EMAIL SERVICE] No recipient email found for order:', order.order_number);
      return {
        success: false,
        error: 'No recipient email address found'
      };
    }

    const htmlContent = this.generateOrderConfirmationHTML(order, orderItems);
    const subject = `Order Confirmation - ${order.order_number} | Food Club`;

    console.log('📧 [EMAIL SERVICE] Sending email to:', recipientEmail, 'Subject:', subject);

    return this.sendEmail({
      to: recipientEmail,
      subject,
      htmlContent,
      tags: ['order-confirmation', 'transactional']
    });
  }

  /**
   * Send order status update email
   */
  async sendOrderStatusUpdate(order: any, newStatus: string): Promise<EmailResult> {
    const statusMessages: Record<string, string> = {
      'confirmed': 'Your order has been confirmed!',
      'preparing': 'Your order is being prepared',
      'on_the_way': 'Your order is on the way!',
      'completed': 'Your order has been delivered!',
      'cancelled': 'Your order has been cancelled'
    };

    const htmlContent = this.generateOrderStatusUpdateHTML(order, newStatus);
    const subject = `${statusMessages[newStatus] || 'Order Update'} - ${order.order_number}`;

    return this.sendEmail({
      to: order.user?.email || order.customer_email,
      subject,
      htmlContent,
      tags: ['order-status', 'transactional']
    });
  }

  /**
   * Send payment receipt email
   */
  async sendPaymentReceipt(payment: any, order: any): Promise<EmailResult> {
    const htmlContent = this.generatePaymentReceiptHTML(payment, order);
    const subject = `Payment Receipt - ${order.order_number} | Food Club`;

    return this.sendEmail({
      to: order.user?.email || order.customer_email,
      subject,
      htmlContent,
      tags: ['payment-receipt', 'transactional']
    });
  }

  /**
   * Generate order confirmation email HTML
   */
  private generateOrderConfirmationHTML(order: any, orderItems: any[]): string {
    const orderDate = new Date(order.created_at).toLocaleString('en-IN', {
      dateStyle: 'long',
      timeStyle: 'short'
    });

    const itemsHTML = orderItems.map(item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">
          ${item.menu_item?.name || item.name} x${item.quantity}
          ${item.special_instructions ? `<br><small style="color: #666;">Note: ${item.special_instructions}</small>` : ''}
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
          ₹${item.total_price.toFixed(2)}
        </td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Confirmation</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4;">
        <div style="max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #ff6b35, #f7931e); color: white; padding: 30px; text-align: center;">
            <img src="https://ik.imagekit.io/foodclub/LOGO/Untitled%20design%20(10).png" alt="Food Club Logo" width="200" height="auto" style="max-width: 200px; height: auto; margin: 0 auto 15px; display: block; border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic;" />
            <p style="margin: 10px 0 0 0; font-size: 18px; color: white;">Order Confirmation</p>
          </div>

          <!-- Content -->
          <div style="padding: 30px;">
            <h2 style="color: #ff6b35; margin-top: 0;">Thank you for your order!</h2>
            <p>Hi ${order.user?.full_name || order.customer_name || 'there'},</p>
            <p>We've received your order and is awaiting confirmation by cafe. Here are the details:</p>

            <!-- Order Details -->
            <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0;"><strong>Order Number:</strong> ${order.order_number}</p>
              <p style="margin: 0 0 10px 0;"><strong>Order Date:</strong> ${orderDate}</p>
              <p style="margin: 0 0 10px 0;"><strong>Cafe:</strong> ${order.cafe?.name || 'N/A'}</p>
              <p style="margin: 0;"><strong>Delivery Address:</strong> ${this.formatDeliveryAddress(order)}</p>
            </div>

            <!-- Order Items -->
            <h3 style="color: #333; margin-top: 30px;">Order Items</h3>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              ${itemsHTML}
              <tr>
                <td style="padding: 15px 10px; border-top: 2px solid #ff6b35; font-weight: bold; text-align: right;" colspan="2">
                  Total: ₹${order.total_amount?.toFixed(2) || '0.00'}
                </td>
              </tr>
            </table>

            <!-- Payment Info -->
            <div style="background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107; margin: 20px 0;">
              <p style="margin: 0;"><strong>Payment Method:</strong> ${order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method?.toUpperCase() || 'N/A'}</p>
              ${order.payment_method === 'cod' ? '<p style="margin: 10px 0 0 0; font-size: 13px; color: #666;">Please keep exact change ready for delivery.</p>' : ''}
            </div>

            <!-- Next Steps -->
            <div style="background: #e3f2fd; padding: 20px; border-radius: 5px; border-left: 4px solid #2196f3; margin: 20px 0;">
              <p style="margin: 0 0 10px 0; font-weight: bold; color: #1976d2;">📱 What's Next?</p>
              <ul style="margin: 0; padding-left: 20px; color: #666;">
                <li style="margin-bottom: 5px;">The cafe will confirm your order shortly</li>
                <li style="margin-bottom: 5px;">You'll receive an email when your order is confirmed</li>
                <li style="margin-bottom: 5px;">Track your order status in real-time</li>
                <li>Get notified when your order is ready for delivery</li>
              </ul>
            </div>

            <!-- Estimated Delivery -->
            ${order.estimated_delivery ? `
              <div style="background: #d4edda; padding: 15px; border-radius: 5px; border-left: 4px solid #28a745; margin: 20px 0;">
                <p style="margin: 0;"><strong>⏰ Estimated Delivery:</strong> ${new Date(order.estimated_delivery).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}</p>
                <p style="margin: 10px 0 0 0; font-size: 13px; color: #666;">Delivery time may vary based on order volume and distance.</p>
              </div>
            ` : ''}

            <!-- CTA -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}/orders" 
                 style="display: inline-block; background: #ff6b35; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                Track Your Order
              </a>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 30px;">
              If you have any questions, call/WhatsApp us at +91 96258 51220 or email support@mujfoodclub.in
            </p>
          </div>

          <!-- Footer -->
          <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 14px;">
            <p style="margin: 0; font-weight: bold; color: #333;">Food Club</p>
            <p style="margin: 5px 0; color: #666;">Connecting Students with Great Food</p>
            <p style="margin: 10px 0 5px 0;">
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}" style="color: #ff6b35; text-decoration: none; margin: 0 10px;">Visit Website</a> | 
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}/orders" style="color: #ff6b35; text-decoration: none; margin: 0 10px;">My Orders</a>
            </p>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">
              For support, email us at <a href="mailto:support@mujfoodclub.in" style="color: #ff6b35; text-decoration: none;">support@mujfoodclub.in</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate order status update email HTML
   */
  private generateOrderStatusUpdateHTML(order: any, newStatus: string): string {
    const statusInfo: Record<string, { message: string; color: string; title: string; details?: string }> = {
      'confirmed': { 
        message: 'Your order has been confirmed!', 
        color: '#28a745',
        title: 'Order Confirmed',
        details: 'The cafe has accepted your order and will start preparing it shortly. We\'ll notify you when it\'s ready!'
      },
      'preparing': { message: 'Your order is being prepared by the kitchen.', color: '#ffc107', title: 'Preparing Your Order' },
      'on_the_way': { message: 'Your order is on the way to you!', color: '#17a2b8', title: 'Out for Delivery' },
      'completed': { 
        message: 'Your order has been delivered!', 
        color: '#28a745',
        title: 'Order Delivered',
        details: 'We hope you enjoyed your meal! Your feedback helps us serve you better.'
      },
      'cancelled': { message: 'Your order has been cancelled.', color: '#dc3545', title: 'Order Cancelled' }
    };

    const info = statusInfo[newStatus] || { message: 'Your order status has been updated.', color: '#6c757d', title: 'Status Update' };
    const orderDate = new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
    const estimatedTime = order.estimated_delivery ? new Date(order.estimated_delivery).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }) : null;

    // Enhanced content for confirmed status
    const confirmedContent = newStatus === 'confirmed' ? `
      <div style="background: #e8f5e9; padding: 20px; border-radius: 5px; border-left: 4px solid #28a745; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>📋 Order Summary:</strong></p>
        <p style="margin: 0 0 5px 0;"><strong>Cafe:</strong> ${order.cafe?.name || 'N/A'}</p>
        <p style="margin: 0 0 5px 0;"><strong>Order Date:</strong> ${orderDate}</p>
        <p style="margin: 0 0 5px 0;"><strong>Total Amount:</strong> ₹${order.total_amount?.toFixed(2) || '0.00'}</p>
        ${estimatedTime ? `<p style="margin: 0;"><strong>Estimated Delivery:</strong> ${estimatedTime}</p>` : ''}
      </div>
      ${info.details ? `<p style="color: #666; margin: 20px 0;">${info.details}</p>` : ''}
    ` : '';

    // Enhanced content for completed status with invoice
    const completedContent = newStatus === 'completed' ? `
      <div style="background: #e8f5e9; padding: 20px; border-radius: 5px; border-left: 4px solid #28a745; margin: 20px 0;">
        <p style="margin: 0 0 10px 0;"><strong>✅ Delivery Complete!</strong></p>
        <p style="margin: 0 0 5px 0;"><strong>Cafe:</strong> ${order.cafe?.name || 'N/A'}</p>
        <p style="margin: 0 0 5px 0;"><strong>Order Date:</strong> ${orderDate}</p>
        <p style="margin: 0;"><strong>Total Amount:</strong> ₹${order.total_amount?.toFixed(2) || '0.00'}</p>
      </div>
      ${info.details ? `<p style="color: #666; margin: 20px 0;">${info.details}</p>` : ''}
      
      <!-- Tax Invoice -->
      ${this.generateInvoiceHTML(order)}
      
      <div style="background: #fff3cd; padding: 20px; border-radius: 5px; border-left: 4px solid #ffc107; margin: 20px 0;">
        <p style="margin: 0 0 10px 0; font-weight: bold;">⭐ Rate Your Experience</p>
        <p style="margin: 0 0 15px 0; color: #666;">Help us improve by sharing your feedback about this order.</p>
        <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}/order-confirmation/${order.id}" 
           style="display: inline-block; background: #ff6b35; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">
          Rate & Review Order
        </a>
      </div>
    ` : '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4;">
        <div style="max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="background: ${info.color}; color: white; padding: 30px; text-align: center;">
            <img src="https://ik.imagekit.io/foodclub/LOGO/Untitled%20design%20(10).png" alt="Food Club Logo" width="180" height="auto" style="max-width: 180px; height: auto; margin: 0 auto 15px; display: block; background: white; padding: 10px; border-radius: 8px; border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic;" />
            <p style="margin: 10px 0 0 0; font-size: 18px; color: white;">${info.title}</p>
          </div>
          <div style="padding: 30px;">
            <h2 style="color: ${info.color}; margin-top: 0;">${info.message}</h2>
            <p>Hi ${order.user?.full_name || order.customer_name || 'there'},</p>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Order Number:</strong> ${order.order_number}</p>
              <p style="margin: 10px 0 0 0;"><strong>Status:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
            </div>
            ${confirmedContent}
            ${completedContent}
            <div style="text-align: center; margin: 30px 0;">
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}/orders" 
                 style="display: inline-block; background: ${info.color}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                View Order Details
              </a>
            </div>
          </div>
          <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 14px;">
            <p style="margin: 0; font-weight: bold; color: #333;">Food Club</p>
            <p style="margin: 5px 0; color: #666;">Connecting Students with Great Food</p>
            <p style="margin: 10px 0 5px 0;">
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}" style="color: #ff6b35; text-decoration: none; margin: 0 10px;">Visit Website</a> | 
              <a href="${import.meta.env.VITE_APP_URL || 'https://mujfoodclub.in'}/orders" style="color: #ff6b35; text-decoration: none; margin: 0 10px;">My Orders</a>
            </p>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">
              For support, email us at <a href="mailto:support@mujfoodclub.in" style="color: #ff6b35; text-decoration: none;">support@mujfoodclub.in</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate payment receipt email HTML
   */
  private generatePaymentReceiptHTML(payment: any, order: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4;">
        <div style="max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">✅ Payment Receipt</h1>
          </div>
          <div style="padding: 30px;">
            <h2 style="color: #28a745; margin-top: 0;">Payment Successful!</h2>
            <p>Hi ${order.user?.full_name || order.customer_name || 'there'},</p>
            <p>Your payment has been processed successfully. Here's your receipt:</p>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0;"><strong>Transaction ID:</strong> ${payment.gateway_transaction_id || payment.id}</p>
              <p style="margin: 0 0 10px 0;"><strong>Order Number:</strong> ${order.order_number}</p>
              <p style="margin: 0 0 10px 0;"><strong>Amount Paid:</strong> ₹${payment.amount.toFixed(2)}</p>
              <p style="margin: 0 0 10px 0;"><strong>Payment Method:</strong> ${payment.payment_method.toUpperCase()}</p>
              <p style="margin: 0;"><strong>Date:</strong> ${new Date(payment.paid_at || payment.created_at).toLocaleString('en-IN')}</p>
            </div>
            <p style="color: #666; font-size: 14px;">This is your payment receipt. Please keep it for your records.</p>
          </div>
          <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 14px;">
            <p style="margin: 0; font-weight: bold; color: #333;">Food Club</p>
            <p style="margin: 5px 0; color: #666;">Connecting Students with Great Food</p>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">
              For support, email us at <a href="mailto:support@mujfoodclub.in" style="color: #ff6b35; text-decoration: none;">support@mujfoodclub.in</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate professional invoice HTML (similar to Swiggy format)
   */
  private generateInvoiceHTML(order: any): string {
    const invoiceDate = new Date(order.completed_at || order.created_at).toLocaleDateString('en-IN', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric' 
    });
    const invoiceNumber = `INV-${order.order_number}`;
    const orderDate = new Date(order.created_at).toLocaleString('en-IN', { 
      dateStyle: 'long', 
      timeStyle: 'short' 
    });
    const deliveryDate = order.completed_at ? new Date(order.completed_at).toLocaleString('en-IN', { 
      dateStyle: 'long', 
      timeStyle: 'short' 
    }) : null;

    // Calculate subtotal from order items
    const orderItems = order.order_items || [];
    const subtotal = orderItems.reduce((sum: number, item: any) => sum + (item.total_price || 0), 0);
    // Calculate delivery charge based on delivery location
    const isDelivery = order.delivery_block && !['DINE_IN', 'TAKEAWAY'].includes(order.delivery_block);
    let deliveryCharge = 0;
    if (isDelivery) {
      // Calculate based on delivery location: OFF_CAMPUS or delivery_address = ₹25, otherwise ₹10
      const isOffCampusDelivery = order.delivery_block === 'OFF_CAMPUS' || 
                                 (order.delivery_address && order.delivery_address.trim() !== '');
      deliveryCharge = isOffCampusDelivery ? 25 : 10;
    }
    const discountAmount = order.discount_amount || 0;
    const netAmount = subtotal - discountAmount;
    
    // Calculate GST if applicable - only when cafe has enable_gst = true in database
    const isGSTApplicable = order.cafe?.enable_gst === true;
    
    // Get GST rate from cafe settings or use default 5% (2.5% CGST + 2.5% SGST)
    const gstRate = isGSTApplicable ? (order.cafe?.gst_rate || 5.0) : 0;
    const cgst = isGSTApplicable ? (netAmount * (gstRate / 200)) : 0; // Divide by 200 for 2.5% from 5%
    const sgst = isGSTApplicable ? (netAmount * (gstRate / 200)) : 0;
    const totalGST = cgst + sgst;
    const grandTotal = netAmount + deliveryCharge + totalGST;

    // Generate items table
    const itemsRows = orderItems.map((item: any, index: number) => `
      <tr style="border-bottom: 1px solid #e0e0e0;">
        <td style="padding: 12px; text-align: center;">${index + 1}</td>
        <td style="padding: 12px;">${item.menu_item?.name || item.name || 'Item'}${item.special_instructions ? `<br><small style="color: #666;">Note: ${item.special_instructions}</small>` : ''}</td>
        <td style="padding: 12px; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; text-align: right;">₹${(item.unit_price || item.menu_item?.price || 0).toFixed(2)}</td>
        <td style="padding: 12px; text-align: right;">₹${(item.total_price || 0).toFixed(2)}</td>
      </tr>
    `).join('');

    // Convert total to words (simple version)
    const numberToWords = (num: number): string => {
      const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 
                    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
      const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
      
      if (num === 0) return 'Zero';
      if (num < 20) return ones[Math.floor(num)];
      if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + ones[Math.floor(num % 10)] : '');
      if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' ' + numberToWords(num % 100) : '');
      if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + numberToWords(num % 1000) : '');
      return 'Large Amount';
    };

    const totalInWords = numberToWords(Math.floor(grandTotal)) + ' Rupees' + 
                        (grandTotal % 1 !== 0 ? ' and ' + Math.round((grandTotal % 1) * 100) + ' Paise' : '') + ' Only';

    return `
      <div style="background: white; border: 2px solid #e0e0e0; border-radius: 8px; margin: 30px 0; padding: 0; overflow: hidden;">
        <!-- Invoice Header -->
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-bottom: 2px solid #e0e0e0;">
          <img src="https://ik.imagekit.io/foodclub/LOGO/Untitled%20design%20(10).png" alt="Food Club Logo" width="150" height="auto" style="max-width: 150px; height: auto; margin: 0 auto 10px; display: block; border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic;" />
          <h2 style="margin: 0; color: #333; font-size: 24px; font-weight: bold;">TAX INVOICE</h2>
        </div>

        <!-- Invoice Details -->
        <div style="padding: 20px;">
          <!-- Customer and Order Info -->
          <div style="display: flex; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap;">
            <div style="flex: 1; min-width: 250px; margin-bottom: 15px;">
              <p style="margin: 0 0 8px 0; font-weight: bold; color: #333;">Invoice To:</p>
              <p style="margin: 0 0 5px 0; color: #666;">${order.user?.full_name || order.customer_name || 'Customer'}</p>
              <p style="margin: 0 0 5px 0; color: #666; font-size: 13px;">${this.formatDeliveryAddress(order)}</p>
              <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">GSTIN: Unregistered</p>
            </div>
            <div style="flex: 1; min-width: 250px; text-align: right; margin-bottom: 15px;">
              <p style="margin: 0 0 8px 0; font-weight: bold; color: #333;">Order Details:</p>
              <p style="margin: 0 0 5px 0; color: #666; font-size: 13px;"><strong>Order ID:</strong> ${order.order_number}</p>
              <p style="margin: 0 0 5px 0; color: #666; font-size: 13px;"><strong>Invoice No:</strong> ${invoiceNumber}</p>
              <p style="margin: 0 0 5px 0; color: #666; font-size: 13px;"><strong>Date:</strong> ${invoiceDate}</p>
              <p style="margin: 0 0 5px 0; color: #666; font-size: 13px;"><strong>Order Placed:</strong> ${orderDate}</p>
              ${deliveryDate ? `<p style="margin: 0; color: #666; font-size: 13px;"><strong>Order Delivered:</strong> ${deliveryDate}</p>` : ''}
            </div>
          </div>

          <!-- Restaurant Info -->
          <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: #333;">Invoice issued by Food Club on behalf of:</p>
            <p style="margin: 0 0 5px 0; color: #666; font-weight: bold;">${order.cafe?.name || 'Restaurant'}</p>
            <p style="margin: 0; color: #999; font-size: 12px;">Restaurant GSTIN: ${order.cafe?.gstin || 'Unregistered'}</p>
          </div>

          <!-- Items Table -->
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background: #f8f9fa; border-bottom: 2px solid #e0e0e0;">
                <th style="padding: 12px; text-align: center; font-weight: bold; color: #333;">Sr No</th>
                <th style="padding: 12px; text-align: left; font-weight: bold; color: #333;">Description</th>
                <th style="padding: 12px; text-align: center; font-weight: bold; color: #333;">Qty</th>
                <th style="padding: 12px; text-align: right; font-weight: bold; color: #333;">Unit Price</th>
                <th style="padding: 12px; text-align: right; font-weight: bold; color: #333;">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>

          <!-- Price Breakdown -->
          <div style="margin-top: 20px; padding-top: 20px; border-top: 2px solid #e0e0e0;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span style="color: #666;">Subtotal:</span>
              <span style="font-weight: bold; color: #333;">₹${subtotal.toFixed(2)}</span>
            </div>
            ${discountAmount > 0 ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #28a745;">
              <span>Food Club Discount:</span>
              <span style="font-weight: bold;">-₹${discountAmount.toFixed(2)}</span>
            </div>
            ` : ''}
            ${deliveryCharge > 0 ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span style="color: #666;">Delivery Charge:</span>
              <span style="font-weight: bold; color: #333;">₹${deliveryCharge.toFixed(2)}</span>
            </div>
            ` : ''}
            ${isGSTApplicable ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span style="color: #666;">Govt. Taxes:</span>
              <span style="font-weight: bold; color: #333;">₹${totalGST.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px;">
              <span style="color: #999;">&nbsp;&nbsp;CGST @2.5%: ₹${cgst.toFixed(2)} | SGST @2.5%: ₹${sgst.toFixed(2)}</span>
            </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; margin-top: 15px; padding-top: 15px; border-top: 2px solid #e0e0e0;">
              <span style="font-weight: bold; font-size: 18px; color: #333;">Grand Total:</span>
              <span style="font-weight: bold; font-size: 18px; color: #ff6b35;">₹${grandTotal.toFixed(2)}</span>
            </div>
            <p style="margin: 10px 0 0 0; color: #666; font-size: 13px; font-style: italic;">
              Total in words: ${totalInWords}
            </p>
          </div>

          <!-- Company Details -->
          <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin-top: 20px; font-size: 12px; color: #666;">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: #333;">Food Club (Plattr Technologies LLP)</p>
            ${import.meta.env.VITE_COMPANY_GSTIN ? `<p style="margin: 0 0 5px 0;">GSTIN: ${import.meta.env.VITE_COMPANY_GSTIN}</p>` : ''}
            ${import.meta.env.VITE_COMPANY_FSSAI ? `<p style="margin: 0 0 5px 0;">FSSAI: ${import.meta.env.VITE_COMPANY_FSSAI}</p>` : ''}
            <p style="margin: 0;">Address: 761 Sector 28, Faridabad, Haryana 121008</p>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Format delivery address for display
   */
  private formatDeliveryAddress(order: any): string {
    // Always prioritize delivery_address if it exists (user-entered address)
    if (order.delivery_address && order.delivery_address.trim()) {
      return order.delivery_address;
    }
    
    // For on-campus orders, format delivery_block nicely
    if (order.delivery_block) {
      const block = order.delivery_block;
      
      // Format common block values
      const blockFormats: Record<string, string> = {
        'DINE_IN': 'Dine In',
        'TAKEAWAY': 'Takeaway',
        'B1': 'Block B1',
        'B2': 'Block B2',
        'B3': 'Block B3',
        'B4': 'Block B4',
        'B5': 'Block B5',
        'B6': 'Block B6',
      };
      
      // Return formatted block or original if not in map
      return blockFormats[block] || block.replace(/_/g, ' ');
    }
    
    // Fallback
    return 'N/A';
  }

  /**
   * Convert HTML to plain text (simple version)
   */
  private htmlToText(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }
}

// Export singleton instance
export const emailService = new EmailService();

// Export class for testing
export { EmailService };

