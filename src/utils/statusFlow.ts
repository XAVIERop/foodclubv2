/**
 * Context-aware status flow utilities
 * Determines available order statuses based on cafe location scope and order type
 */

export type OrderStatus = 'received' | 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'completed' | 'cancelled';

interface OrderContext {
  delivery_block: string;
  delivery_address?: string | null;
  cafe?: {
    location_scope?: 'ghs' | 'off_campus';
  } | null;
}

/**
 * Get the available next statuses for an order based on its context
 * 
 * Status flows:
 * - Dine-in/Takeaway (any cafe): received → preparing → completed
 * - Off-campus delivery: received → preparing → ready → on_the_way → completed
 * - GHS delivery: received → preparing → on_the_way → completed
 */
export function getAvailableStatuses(
  currentStatus: OrderStatus,
  orderContext?: OrderContext
): OrderStatus[] {
  // Determine order type
  const isDineIn = orderContext?.delivery_block === 'DINE_IN';
  const isTakeaway = orderContext?.delivery_block === 'TAKEAWAY';
  const isOffCampusCafe = orderContext?.cafe?.location_scope === 'off_campus';
  const isDelivery = !isDineIn && !isTakeaway;

  // Dine-in and Takeaway: received → preparing → completed (no on_the_way or ready)
  if (isDineIn || isTakeaway) {
    switch (currentStatus) {
      case 'received':
        return ['preparing', 'cancelled'];
      case 'preparing':
        return ['completed', 'cancelled'];
      case 'completed':
      case 'cancelled':
        return [];
      default:
        // If order is in a status not valid for dine-in/takeaway, allow moving to next valid status
        if (currentStatus === 'confirmed') {
          return ['preparing', 'cancelled'];
        }
        if (currentStatus === 'ready' || currentStatus === 'on_the_way') {
          return ['completed', 'cancelled'];
        }
        return [];
    }
  }

  // Off-campus delivery: received → preparing → ready → on_the_way → completed
  if (isDelivery && isOffCampusCafe) {
    switch (currentStatus) {
      case 'received':
        return ['preparing', 'cancelled'];
      case 'preparing':
        return ['ready', 'cancelled'];
      case 'ready':
        return ['on_the_way', 'cancelled'];
      case 'on_the_way':
        return ['completed']; // Cannot cancel orders that are out for delivery
      case 'completed':
      case 'cancelled':
        return [];
      default:
        // Handle migration cases (confirmed status)
        if (currentStatus === 'confirmed') {
          return ['preparing', 'cancelled'];
        }
        return [];
    }
  }

  // GHS delivery: received → preparing → on_the_way → completed (no ready)
  if (isDelivery) {
    switch (currentStatus) {
      case 'received':
        return ['preparing', 'cancelled'];
      case 'preparing':
        return ['on_the_way', 'cancelled'];
      case 'on_the_way':
        return ['completed']; // Cannot cancel orders that are out for delivery
      case 'completed':
      case 'cancelled':
        return [];
      default:
        // Handle migration cases (confirmed or ready status for GHS)
        if (currentStatus === 'confirmed') {
          return ['preparing', 'cancelled'];
        }
        if (currentStatus === 'ready') {
          return ['on_the_way', 'cancelled'];
        }
        return [];
    }
  }

  // Fallback for unknown contexts
  return [];
}

/**
 * Get the next status in the flow for an order based on its context
 */
export function getNextStatus(
  currentStatus: OrderStatus,
  orderContext?: OrderContext
): OrderStatus | null {
  const availableStatuses = getAvailableStatuses(currentStatus, orderContext);
  // Filter out 'cancelled' and return the first available next status
  const nextStatuses = availableStatuses.filter(s => s !== 'cancelled' && s !== currentStatus);
  return nextStatuses.length > 0 ? nextStatuses[0] : null;
}

/**
 * Get the full status flow array for an order based on its context
 */
export function getStatusFlow(orderContext?: OrderContext): OrderStatus[] {
  const isDineIn = orderContext?.delivery_block === 'DINE_IN';
  const isTakeaway = orderContext?.delivery_block === 'TAKEAWAY';
  const isOffCampusCafe = orderContext?.cafe?.location_scope === 'off_campus';
  const isDelivery = !isDineIn && !isTakeaway;

  if (isDineIn || isTakeaway) {
    // Dine-in/Takeaway: received → preparing → completed
    return ['received', 'preparing', 'completed'];
  }

  if (isDelivery && isOffCampusCafe) {
    // Off-campus delivery: received → preparing → ready → on_the_way → completed
    return ['received', 'preparing', 'ready', 'on_the_way', 'completed'];
  }

  // GHS delivery: received → preparing → on_the_way → completed
  return ['received', 'preparing', 'on_the_way', 'completed'];
}

