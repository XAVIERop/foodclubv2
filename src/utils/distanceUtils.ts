/**
 * Distance calculation utilities
 * Uses Haversine formula to calculate distance between two coordinates
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param lat1 Latitude of first point
 * @param lng1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lng2 Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Calculate delivery charge based on distance for off-campus cafes
 * @param distanceKm Distance in kilometers
 * @returns Delivery charge in rupees
 */
export function calculateDeliveryChargeByDistance(distanceKm: number): number {
  if (distanceKm < 3) {
    return 25; // ₹25 for < 3km
  } else if (distanceKm >= 3 && distanceKm <= 5) {
    return 40; // ₹40 for 3-5km
  } else if (distanceKm > 5 && distanceKm <= 8) {
    return 60; // ₹60 for 5-8km
  } else {
    // For distances > 8km, return 60 (or you can add another tier)
    return 60;
  }
}

/**
 * Calculate commission for off-campus cafes
 * @param orderTotal Order total amount (excluding delivery charge)
 * @param isOffCampus Whether the cafe is off-campus
 * @returns Commission amount (10% for off-campus, 0 for GHS)
 */
export function calculateCommission(
  orderTotal: number,
  isOffCampus: boolean
): number {
  if (!isOffCampus) {
    return 0; // No commission for GHS cafes
  }
  
  // 10% commission for off-campus cafes
  return Math.round((orderTotal * 0.1) * 100) / 100; // Round to 2 decimal places
}


