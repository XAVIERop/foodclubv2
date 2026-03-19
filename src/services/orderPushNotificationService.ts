/**
 * Order Push Notification Service
 * Integrates push notifications with order status updates,
 * payment confirmations, loyalty points, reviews, and more.
 */

import { supabase } from '@/integrations/supabase/client';

export interface OrderStatusNotificationData {
  orderId: string;
  orderNumber: string;
  userId: string;
  cafeId: string;
  status: string;
  totalAmount?: number;
  customerName?: string;
}

class OrderPushNotificationService {
  private static instance: OrderPushNotificationService;

  private constructor() {}

  static getInstance(): OrderPushNotificationService {
    if (!OrderPushNotificationService.instance) {
      OrderPushNotificationService.instance = new OrderPushNotificationService();
    }
    return OrderPushNotificationService.instance;
  }

  // ───────────────────────────────────────────────────────
  // Helper – fire-and-forget edge function call
  // ───────────────────────────────────────────────────────
  private async sendPush(body: Record<string, unknown>): Promise<boolean> {
    try {
      const { error } = await supabase.functions.invoke('send-push-notification', { body });
      if (error) {
        console.error('Push notification error:', error);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Push notification exception:', err);
      return false;
    }
  }

  // ───────────────────────────────────────────────────────
  // 1. Order Status Updates → Customer
  // ───────────────────────────────────────────────────────
  async sendOrderStatusNotification(data: OrderStatusNotificationData): Promise<boolean> {
    const statusMessages: Record<string, { heading: string; content: string }> = {
      received: {
        heading: 'Order Received! 🎉',
        content: `Your order #${data.orderNumber} has been received and is being processed.`,
      },
      confirmed: {
        heading: 'Order Confirmed! ✅',
        content: `Your order #${data.orderNumber} has been confirmed by the cafe.`,
      },
      preparing: {
        heading: 'Order Being Prepared! 👨‍🍳',
        content: `Your order #${data.orderNumber} is now being prepared.`,
      },
      ready: {
        heading: 'Order Ready! 🔔',
        content: `Your order #${data.orderNumber} is ready for pickup!`,
      },
      on_the_way: {
        heading: 'Order Out for Delivery! 🚚',
        content: `Your order #${data.orderNumber} is on its way to you.`,
      },
      completed: {
        heading: 'Order Delivered! 🎊',
        content: `Your order #${data.orderNumber} has been delivered. Enjoy your meal!`,
      },
      cancelled: {
        heading: 'Order Cancelled ❌',
        content: `Your order #${data.orderNumber} has been cancelled.`,
      },
    };

    const message = statusMessages[data.status] || {
      heading: 'Order Update',
      content: `Your order #${data.orderNumber} status has been updated to ${data.status}.`,
    };

    return this.sendPush({
      userId: data.userId,
      heading: message.heading,
      content: message.content,
      data: {
        type: 'order_status_update',
        order_id: data.orderId,
        order_number: data.orderNumber,
        status: data.status,
      },
      url: `/order-confirmation/${data.orderId}`,
      notificationType: `order_${data.status}`,
    });
  }

  // ───────────────────────────────────────────────────────
  // 2. New Order → Cafe Staff
  // ───────────────────────────────────────────────────────
  async sendNewOrderNotificationToCafe(data: OrderStatusNotificationData): Promise<boolean> {
    return this.sendPush({
      cafeId: data.cafeId,
      heading: 'New Order Received! 📦',
      content: `Order #${data.orderNumber} for ₹${data.totalAmount || 0} from ${data.customerName || 'Customer'}`,
      data: {
        type: 'new_order',
        order_id: data.orderId,
        order_number: data.orderNumber,
        total_amount: data.totalAmount,
      },
      url: `/pos-dashboard?order=${data.orderId}`,
      notificationType: 'new_order_for_cafe',
    });
  }

  // ───────────────────────────────────────────────────────
  // 2b. New Order → Operations Team (super admins)
  // ───────────────────────────────────────────────────────
  async sendNewOrderNotificationToOps(data: OrderStatusNotificationData & { cafeName?: string }): Promise<boolean> {
    return this.sendPush({
      targetRole: 'super_admin',
      heading: `New Order: ${data.orderNumber} 📦`,
      content: `₹${data.totalAmount || 0} from ${data.customerName || 'Customer'} at ${data.cafeName || 'Cafe'}`,
      data: {
        type: 'new_order_ops',
        order_id: data.orderId,
        order_number: data.orderNumber,
        total_amount: data.totalAmount,
        cafe_id: data.cafeId,
        cafe_name: data.cafeName,
      },
      url: `/operations`,
      notificationType: 'new_order_ops',
    });
  }

  // ───────────────────────────────────────────────────────
  // 3. Loyalty Points Earned → Customer
  // ───────────────────────────────────────────────────────
  async sendPointsEarnedNotification(
    userId: string,
    pointsEarned: number,
    cafeName: string,
    orderId: string,
  ): Promise<boolean> {
    if (!userId || pointsEarned <= 0) return false;

    return this.sendPush({
      userId,
      heading: 'Points Earned! 🌟',
      content: `You earned ${pointsEarned} loyalty points from ${cafeName}. Keep ordering to unlock rewards!`,
      data: {
        type: 'points_earned',
        order_id: orderId,
        points: pointsEarned,
        cafe_name: cafeName,
      },
      url: '/profile',
      notificationType: 'points_earned',
    });
  }

  // ───────────────────────────────────────────────────────
  // 4. Payment Confirmation → Customer
  // ───────────────────────────────────────────────────────
  async sendPaymentConfirmationNotification(
    userId: string,
    orderNumber: string,
    amount: number,
    paymentMethod: string,
    orderId: string,
  ): Promise<boolean> {
    if (!userId) return false;

    const methodLabel = paymentMethod === 'razorpay' ? 'Online Payment' : paymentMethod === 'phonepe' ? 'PhonePe' : paymentMethod;

    return this.sendPush({
      userId,
      heading: 'Payment Confirmed! 💳',
      content: `₹${amount.toFixed(2)} paid via ${methodLabel} for order #${orderNumber}`,
      data: {
        type: 'payment_confirmation',
        order_id: orderId,
        order_number: orderNumber,
        amount,
        payment_method: paymentMethod,
      },
      url: `/order-confirmation/${orderId}`,
      notificationType: 'payment_confirmation',
    });
  }

  // ───────────────────────────────────────────────────────
  // 5. Review Reminder → Customer (sent when order completes)
  // ───────────────────────────────────────────────────────
  async sendReviewReminderNotification(
    userId: string,
    orderNumber: string,
    cafeName: string,
    orderId: string,
  ): Promise<boolean> {
    if (!userId) return false;

    return this.sendPush({
      userId,
      heading: 'How was your meal? ⭐',
      content: `Rate your experience with ${cafeName} (order #${orderNumber}) and help others choose!`,
      data: {
        type: 'review_reminder',
        order_id: orderId,
        order_number: orderNumber,
        cafe_name: cafeName,
      },
      url: `/order-confirmation/${orderId}`,
      notificationType: 'review_reminder',
    });
  }

  // ───────────────────────────────────────────────────────
  // 6. Stale Order Alert → Cafe Staff
  //    (order sitting in "received" for too long)
  // ───────────────────────────────────────────────────────
  async sendStaleOrderAlert(
    cafeId: string,
    orderNumber: string,
    minutesWaiting: number,
    orderId: string,
  ): Promise<boolean> {
    return this.sendPush({
      cafeId,
      heading: `⚠️ Order Waiting ${minutesWaiting}+ min!`,
      content: `Order #${orderNumber} has been waiting for ${minutesWaiting} minutes. Accept or cancel it!`,
      data: {
        type: 'stale_order_alert',
        order_id: orderId,
        order_number: orderNumber,
        minutes_waiting: minutesWaiting,
      },
      url: `/pos-dashboard?order=${orderId}`,
      notificationType: 'stale_order_alert',
    });
  }

  // ───────────────────────────────────────────────────────
  // 7. Cafe Reopened → Broadcast to recent customers
  //    (calls broadcast edge function)
  // ───────────────────────────────────────────────────────
  async sendCafeReopenedNotification(
    cafeId: string,
    cafeName: string,
  ): Promise<boolean> {
    try {
      const { error } = await supabase.functions.invoke('send-broadcast-notification', {
        body: {
          type: 'cafe_reopened',
          cafeId,
          heading: `${cafeName} is Open! 🎉`,
          content: `${cafeName} is now accepting orders. Order your favorites now!`,
          data: { type: 'cafe_reopened', cafe_id: cafeId },
          url: `/cafe/${cafeId}`,
        },
      });
      if (error) {
        console.error('Cafe reopened broadcast error:', error);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Cafe reopened broadcast exception:', err);
      return false;
    }
  }

  // ───────────────────────────────────────────────────────
  // 8. Promotional Notification → Broadcast
  // ───────────────────────────────────────────────────────
  async sendPromotionalNotification(
    heading: string,
    content: string,
    targetType: 'all_users' | 'cafe_customers',
    cafeId?: string,
    url?: string,
  ): Promise<boolean> {
    try {
      const { error } = await supabase.functions.invoke('send-broadcast-notification', {
        body: {
          type: 'promotional',
          targetType,
          cafeId: targetType === 'cafe_customers' ? cafeId : undefined,
          heading,
          content,
          data: { type: 'promotional', cafe_id: cafeId },
          url: url || '/',
        },
      });
      if (error) {
        console.error('Promo broadcast error:', error);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Promo broadcast exception:', err);
      return false;
    }
  }

  // ───────────────────────────────────────────────────────
  // 9. Daily Summary → Cafe Staff
  // ───────────────────────────────────────────────────────
  async sendDailySummaryNotification(
    cafeId: string,
    totalOrders: number,
    totalRevenue: number,
    cancelledOrders: number,
  ): Promise<boolean> {
    return this.sendPush({
      cafeId,
      heading: "Today's Summary 📊",
      content: `Orders: ${totalOrders} | Revenue: ₹${totalRevenue.toFixed(0)} | Cancelled: ${cancelledOrders}`,
      data: {
        type: 'daily_summary',
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        cancelled_orders: cancelledOrders,
      },
      url: '/cafe-dashboard',
      notificationType: 'daily_summary',
    });
  }
}

export const orderPushNotificationService = OrderPushNotificationService.getInstance();
