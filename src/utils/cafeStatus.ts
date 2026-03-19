/**
 * Cafe Status Utility
 * 
 * Single source of truth for determining cafe open/closed status
 * and which order types are currently available.
 * 
 * All timing checks use IST (Indian Standard Time).
 */

export interface CafeStatus {
  isOpen: boolean; // Overall cafe status
  openFor: {
    delivery: boolean; // Can accept delivery orders NOW
    dine_in: boolean;  // Can accept dine-in orders NOW
    takeaway: boolean; // Can accept takeaway orders NOW
  };
  reason?: string; // Why it's closed (for debugging)
}

export interface Cafe {
  accepting_orders?: boolean;
  accept_delivery_orders?: boolean;
  accept_table_orders?: boolean;
  delivery_enabled?: boolean;
  dine_in_enabled?: boolean;
  takeaway_enabled?: boolean;
  delivery_start_time?: string | null;
  delivery_end_time?: string | null;
  delivery_crosses_midnight?: boolean;
  dine_in_start_time?: string | null;
  dine_in_end_time?: string | null;
  takeaway_start_time?: string | null;
  takeaway_end_time?: string | null;
}

/**
 * Helper function to check if current IST time is within a time window
 */
function isTimeWithinWindow(
  startTime: string | undefined | null,
  endTime: string | undefined | null,
  crossesMidnight: boolean = false
): boolean {
  // If no timings configured, allow (backward compatibility)
  if (!startTime || !endTime) return true;

  // Get current IST time
  const nowIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const currentHour = nowIST.getHours();
  const currentMinute = nowIST.getMinutes();
  const currentTimeMinutes = currentHour * 60 + currentMinute;

  // Parse start and end times (format: "HH:MM:SS" or "HH:MM")
  const parseTime = (timeStr: string): number => {
    const parts = timeStr.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    return hours * 60 + minutes;
  };

  const startMinutes = parseTime(startTime);
  const endMinutes = parseTime(endTime);

  // Special case: 24/7 cafes (00:00:00 to 23:59:59)
  if (startMinutes === 0 && endMinutes >= 1439) {
    return true; // Always open
  }

  if (crossesMidnight) {
    // Window crosses midnight (e.g., 23:00 to 02:00)
    // Current time is valid if: >= start OR <= end
    return currentTimeMinutes >= startMinutes || currentTimeMinutes <= endMinutes;
  } else {
    // Normal window (e.g., 11:00 to 23:00)
    return currentTimeMinutes >= startMinutes && currentTimeMinutes <= endMinutes;
  }
}

/**
 * Get comprehensive cafe status including per-order-type availability
 * 
 * Checks in order:
 * 1. accepting_orders flag (if false, cafe is closed)
 * 2. accept_delivery_orders / accept_table_orders flags
 * 3. delivery_enabled / dine_in_enabled / takeaway_enabled flags
 * 4. IST timing windows for each order type
 * 
 * @param cafe - Cafe object with all status fields
 * @returns CafeStatus object with overall status and per-order-type availability
 */
export function getCafeStatus(cafe: Cafe | null | undefined): CafeStatus {
  // Default: closed if no cafe data
  if (!cafe) {
    return {
      isOpen: false,
      openFor: {
        delivery: false,
        dine_in: false,
        takeaway: false,
      },
      reason: 'No cafe data',
    };
  }

  // Step 1: Check old accepting_orders flag (backward compatibility)
  if (cafe.accepting_orders === false) {
    return {
      isOpen: false,
      openFor: {
        delivery: false,
        dine_in: false,
        takeaway: false,
      },
      reason: 'accepting_orders is false',
    };
  }

  // Step 2: Check if both delivery and table orders are disabled
  const deliveryDisabled = cafe.accept_delivery_orders === false;
  const tableDisabled = cafe.accept_table_orders === false;
  if (deliveryDisabled && tableDisabled) {
    return {
      isOpen: false,
      openFor: {
        delivery: false,
        dine_in: false,
        takeaway: false,
      },
      reason: 'Both delivery and table orders disabled',
    };
  }

  // Step 3: Check each order type individually
  // For each type, check: enabled flag + accept flag + timing window

  // Delivery
  const deliveryEnabled = cafe.delivery_enabled !== false; // Default true if not set
  const deliveryAcceptFlag = cafe.accept_delivery_orders !== false; // Default true if not set
  const deliveryInWindow = isTimeWithinWindow(
    cafe.delivery_start_time || undefined,
    cafe.delivery_end_time || undefined,
    cafe.delivery_crosses_midnight || false
  );
  const deliveryOpen = deliveryEnabled && deliveryAcceptFlag && deliveryInWindow;

  // Dine-in
  const dineInEnabled = cafe.dine_in_enabled !== false; // Default true if not set
  const dineInAcceptFlag = cafe.accept_table_orders !== false; // Default true if not set
  const dineInInWindow = isTimeWithinWindow(
    cafe.dine_in_start_time || undefined,
    cafe.dine_in_end_time || undefined,
    false // Dine-in typically doesn't cross midnight
  );
  const dineInOpen = dineInEnabled && dineInAcceptFlag && dineInInWindow;

  // Takeaway
  const takeawayEnabled = cafe.takeaway_enabled !== false; // Default true if not set
  // Takeaway uses either delivery or table accept flag (flexible)
  const takeawayAcceptFlag = (cafe.accept_delivery_orders !== false) || (cafe.accept_table_orders !== false);
  const takeawayInWindow = isTimeWithinWindow(
    cafe.takeaway_start_time || undefined,
    cafe.takeaway_end_time || undefined,
    false // Takeaway typically doesn't cross midnight
  );
  const takeawayOpen = takeawayEnabled && takeawayAcceptFlag && takeawayInWindow;

  // Overall status: open if ANY order type is available
  const isOpen = deliveryOpen || dineInOpen || takeawayOpen;

  return {
    isOpen,
    openFor: {
      delivery: deliveryOpen,
      dine_in: dineInOpen,
      takeaway: takeawayOpen,
    },
    reason: isOpen ? undefined : 'All order types unavailable',
  };
}

/**
 * Legacy helper: Check if cafe is closed
 * Use getCafeStatus().isOpen instead for new code
 */
export function isCafeClosed(cafe: Cafe | null | undefined): boolean {
  return !getCafeStatus(cafe).isOpen;
}


