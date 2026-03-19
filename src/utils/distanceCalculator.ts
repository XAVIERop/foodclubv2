/**
 * Distance Calculator Utility
 * 
 * This utility calculates distance between two locations.
 * Currently uses a simple fallback method, but can be extended
 * to use Google Maps Distance Matrix API for accurate calculations.
 */

interface Location {
  address: string;
  lat?: number;
  lng?: number;
}

/**
 * Known route distances (in km) for common MUJ routes
 * Admin can add more routes as needed
 */
const KNOWN_ROUTES: Record<string, Record<string, number>> = {
  'Manipal University Jaipur': {
    'WTP': 33,
    'Jaipur City Center': 25,
    'Jaipur Railway Station': 28,
    'Jaipur Airport': 35,
    'Pink City': 24,
    'Hawa Mahal': 23,
    'City Palace': 25,
  },
  'WTP': {
    'Manipal University Jaipur': 33,
    'Jaipur City Center': 8,
    'Jaipur Railway Station': 12,
    'Jaipur Airport': 15,
  },
  'Jaipur City Center': {
    'Manipal University Jaipur': 25,
    'WTP': 8,
    'Jaipur Railway Station': 5,
    'Jaipur Airport': 12,
  },
};

/**
 * Calculate distance between two locations
 * 
 * Priority:
 * 1. Use known routes if available
 * 2. Use coordinates if available (Haversine formula)
 * 3. Use Google Maps API if configured (future)
 * 4. Fallback to estimated distance based on address matching
 * 
 * @param from - Pickup location
 * @param to - Dropoff location
 * @returns Distance in kilometers
 */
export async function calculateDistance(
  from: Location,
  to: Location
): Promise<number> {
  // Method 1: Check known routes
  const knownDistance = getKnownRouteDistance(from.address, to.address);
  if (knownDistance) {
    console.log(`Using known route distance: ${knownDistance} km`);
    return knownDistance;
  }

  // Method 2: Use coordinates if available (Haversine formula)
  if (from.lat && from.lng && to.lat && to.lng) {
    const distance = haversineDistance(
      from.lat,
      from.lng,
      to.lat,
      to.lng
    );
    console.log(`Calculated distance using coordinates: ${distance.toFixed(2)} km`);
    return distance;
  }

  // Method 3: Google Maps API (if configured)
  // TODO: Implement Google Maps Distance Matrix API
  // const googleDistance = await getGoogleMapsDistance(from, to);
  // if (googleDistance) return googleDistance;

  // Method 4: Fallback - estimate based on address similarity
  const estimatedDistance = estimateDistance(from.address, to.address);
  console.log(`Estimated distance (fallback): ${estimatedDistance.toFixed(2)} km`);
  return estimatedDistance;
}

/**
 * Get distance from known routes
 */
function getKnownRouteDistance(from: string, to: string): number | null {
  // Normalize addresses for matching
  const normalize = (addr: string) => addr.toLowerCase().trim();
  const fromNorm = normalize(from);
  const toNorm = normalize(to);

  // Check direct route
  if (KNOWN_ROUTES[fromNorm] && KNOWN_ROUTES[fromNorm][toNorm]) {
    return KNOWN_ROUTES[fromNorm][toNorm];
  }

  // Check reverse route
  if (KNOWN_ROUTES[toNorm] && KNOWN_ROUTES[toNorm][fromNorm]) {
    return KNOWN_ROUTES[toNorm][fromNorm];
  }

  // Check partial matches
  for (const [key, routes] of Object.entries(KNOWN_ROUTES)) {
    if (fromNorm.includes(key.toLowerCase()) || key.toLowerCase().includes(fromNorm)) {
      for (const [dest, dist] of Object.entries(routes)) {
        if (toNorm.includes(dest.toLowerCase()) || dest.toLowerCase().includes(toNorm)) {
          return dist;
        }
      }
    }
  }

  return null;
}

/**
 * Calculate distance using Haversine formula (for coordinates)
 * Returns distance in kilometers
 */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Estimate distance based on address matching
 * This is a fallback when coordinates are not available
 */
function estimateDistance(from: string, to: string): number {
  // Simple heuristic: if addresses are very similar, assume short distance
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();

  // If both contain same major location, assume short distance (5km)
  if (fromLower.includes('muj') && toLower.includes('muj')) {
    return 5;
  }

  // If one is MUJ and other is city, assume medium distance (25km)
  if (
    (fromLower.includes('muj') || fromLower.includes('manipal')) &&
    (toLower.includes('city') || toLower.includes('jaipur'))
  ) {
    return 25;
  }

  // Default fallback: assume 20km
  return 20;
}

/**
 * Add a known route to the routes database
 * Can be called by admin to add new routes
 */
export function addKnownRoute(
  from: string,
  to: string,
  distance: number
): void {
  const normalize = (addr: string) => addr.toLowerCase().trim();
  const fromNorm = normalize(from);
  const toNorm = normalize(to);

  if (!KNOWN_ROUTES[fromNorm]) {
    KNOWN_ROUTES[fromNorm] = {};
  }
  KNOWN_ROUTES[fromNorm][toNorm] = distance;

  // Also add reverse route
  if (!KNOWN_ROUTES[toNorm]) {
    KNOWN_ROUTES[toNorm] = {};
  }
  KNOWN_ROUTES[toNorm][fromNorm] = distance;
}

/**
 * Calculate price based on distance and price per km
 */
export function calculatePrice(distanceKm: number, pricePerKm: number): number {
  return Math.round(distanceKm * pricePerKm * 100) / 100; // Round to 2 decimal places
}

