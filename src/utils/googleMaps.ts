/**
 * Google Maps Utility Functions
 * 
 * Provides helper functions for Google Maps integration
 * and checks if the API key is configured.
 */

/**
 * Check if Google Maps API key is configured
 */
export function isGoogleMapsConfigured(): boolean {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return !!apiKey && apiKey !== 'your_google_maps_api_key' && apiKey.trim() !== '';
}

/**
 * Check if Google Maps is loaded in the window
 */
export function isGoogleMapsLoaded(): boolean {
  return typeof window !== 'undefined' && 
         typeof window.google !== 'undefined' && 
         typeof window.google.maps !== 'undefined';
}

/**
 * Wait for Google Maps to load
 */
export function waitForGoogleMaps(timeout: number = 10000): Promise<boolean> {
  return new Promise((resolve) => {
    if (isGoogleMapsLoaded()) {
      resolve(true);
      return;
    }

    const startTime = Date.now();
    const checkInterval = setInterval(() => {
      if (isGoogleMapsLoaded()) {
        clearInterval(checkInterval);
        resolve(true);
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval);
        resolve(false);
      }
    }, 100);
  });
}

/**
 * Calculate distance using Google Maps Distance Matrix API
 * Falls back to Haversine formula if API is not available
 */
export async function calculateDistanceWithGoogleMaps(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<{ distance: number; duration?: number; error?: string }> {
  // Check if Google Maps is configured and loaded
  if (!isGoogleMapsConfigured()) {
    return {
      distance: calculateHaversineDistance(originLat, originLng, destLat, destLng),
      error: 'Google Maps API key not configured. Using estimated distance.'
    };
  }

  if (!isGoogleMapsLoaded()) {
    const loaded = await waitForGoogleMaps(5000);
    if (!loaded) {
      return {
        distance: calculateHaversineDistance(originLat, originLng, destLat, destLng),
        error: 'Google Maps failed to load. Using estimated distance.'
      };
    }
  }

  try {
    const service = new window.google.maps.DistanceMatrixService();
    
    return new Promise((resolve) => {
      service.getDistanceMatrix(
        {
          origins: [{ lat: originLat, lng: originLng }],
          destinations: [{ lat: destLat, lng: destLng }],
          travelMode: window.google.maps.TravelMode.DRIVING,
          unitSystem: window.google.maps.UnitSystem.METRIC,
        },
        (response, status) => {
          if (status === 'OK' && response && response.rows[0]?.elements[0]?.status === 'OK') {
            const element = response.rows[0].elements[0];
            const distanceKm = element.distance.value / 1000; // Convert meters to km
            const durationMinutes = element.duration.value / 60; // Convert seconds to minutes
            
            resolve({
              distance: distanceKm,
              duration: durationMinutes
            });
          } else {
            // Fallback to Haversine
            resolve({
              distance: calculateHaversineDistance(originLat, originLng, destLat, destLng),
              error: `Google Maps API error: ${status}. Using estimated distance.`
            });
          }
        }
      );
    });
  } catch (error) {
    console.warn('Google Maps Distance Matrix API error:', error);
    return {
      distance: calculateHaversineDistance(originLat, originLng, destLat, destLng),
      error: 'Failed to calculate distance with Google Maps. Using estimated distance.'
    };
  }
}

/**
 * Calculate distance using Haversine formula (fallback)
 */
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Load Google Maps script dynamically
 */
export function loadGoogleMapsScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (isGoogleMapsLoaded()) {
      resolve();
      return;
    }

    if (!isGoogleMapsConfigured()) {
      reject(new Error('Google Maps API key not configured'));
      return;
    }

    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,distancematrix`;
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      resolve();
    };
    
    script.onerror = () => {
      reject(new Error('Failed to load Google Maps script'));
    };
    
    document.head.appendChild(script);
  });
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    google: {
      maps: {
        DistanceMatrixService: new () => {
          getDistanceMatrix: (
            request: {
              origins: Array<{ lat: number; lng: number } | string>;
              destinations: Array<{ lat: number; lng: number } | string>;
              travelMode: any;
              unitSystem: any;
            },
            callback: (response: any, status: string) => void
          ) => void;
        };
        TravelMode: {
          DRIVING: any;
        };
        UnitSystem: {
          METRIC: any;
        };
        places: {
          Autocomplete: new (input: HTMLInputElement, options: any) => any;
        };
        LatLngBounds: new (sw: any, ne: any) => any;
        LatLng: new (lat: number, lng: number) => any;
      };
    };
  }
}

