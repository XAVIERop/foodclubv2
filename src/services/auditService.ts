import { supabase } from '@/integrations/supabase/client';

interface AuditLogEntry {
  user_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, any>;
}

/**
 * Log an audit event for administrative actions
 */
export const logAuditEvent = async (entry: AuditLogEntry): Promise<void> => {
  try {
    // Get user's IP and user agent from browser
    const ipAddress = await getClientIP();
    const userAgent = navigator.userAgent;

    // Call the database function to log the event
    const { error } = await supabase.rpc('log_audit_event', {
      p_user_id: entry.user_id,
      p_action: entry.action,
      p_resource_type: entry.resource_type,
      p_resource_id: entry.resource_id || null,
      p_details: entry.details || null
    });

    if (error) {
      console.error('Error logging audit event:', error);
      // Don't throw - audit logging should not break the main flow
    }
  } catch (error) {
    console.error('Error in audit logging:', error);
    // Don't throw - audit logging should not break the main flow
  }
};

/**
 * Get client IP address (simplified - in production, use a proper service)
 */
const getClientIP = async (): Promise<string | null> => {
  try {
    // In a real application, you might want to use a service like ipify
    // For now, we'll return null as IP detection from client-side is limited
    return null;
  } catch {
    return null;
  }
};

/**
 * Helper functions for common audit actions
 */
export const auditActions = {
  createCafe: (userId: string, cafeId: string, cafeName: string) =>
    logAuditEvent({
      user_id: userId,
      action: 'create_cafe',
      resource_type: 'cafe',
      resource_id: cafeId,
      details: { cafe_name: cafeName }
    }),

  updateCafe: (userId: string, cafeId: string, cafeName: string, changes: Record<string, any>) =>
    logAuditEvent({
      user_id: userId,
      action: 'update_cafe',
      resource_type: 'cafe',
      resource_id: cafeId,
      details: { cafe_name: cafeName, changes }
    }),

  deleteCafe: (userId: string, cafeId: string, cafeName: string) =>
    logAuditEvent({
      user_id: userId,
      action: 'delete_cafe',
      resource_type: 'cafe',
      resource_id: cafeId,
      details: { cafe_name: cafeName }
    }),

  createMenuItem: (userId: string, itemId: string, itemName: string, cafeId: string) =>
    logAuditEvent({
      user_id: userId,
      action: 'create_menu_item',
      resource_type: 'menu_item',
      resource_id: itemId,
      details: { item_name: itemName, cafe_id: cafeId }
    }),

  updateMenuItem: (userId: string, itemId: string, itemName: string, changes: Record<string, any>) =>
    logAuditEvent({
      user_id: userId,
      action: 'update_menu_item',
      resource_type: 'menu_item',
      resource_id: itemId,
      details: { item_name: itemName, changes }
    }),

  deleteMenuItem: (userId: string, itemId: string, itemName: string) =>
    logAuditEvent({
      user_id: userId,
      action: 'delete_menu_item',
      resource_type: 'menu_item',
      resource_id: itemId,
      details: { item_name: itemName }
    }),

  updateUser: (userId: string, targetUserId: string, changes: Record<string, any>) =>
    logAuditEvent({
      user_id: userId,
      action: 'update_user',
      resource_type: 'user',
      resource_id: targetUserId,
      details: { changes }
    }),

  recordPayment: (userId: string, paymentId: string, cafeId: string, amount: number) =>
    logAuditEvent({
      user_id: userId,
      action: 'record_payment',
      resource_type: 'subscription',
      resource_id: paymentId,
      details: { cafe_id: cafeId, amount }
    }),

  updateSubscription: (userId: string, cafeId: string, changes: Record<string, any>) =>
    logAuditEvent({
      user_id: userId,
      action: 'update_subscription',
      resource_type: 'subscription',
      resource_id: cafeId,
      details: { changes }
    })
};



