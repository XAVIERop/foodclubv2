import { useRef, useEffect, useCallback } from 'react';
import { isGoogleMapsConfigured, loadGoogleMapsScript } from '@/utils/googleMaps';

interface PlaceResult {
  address: string;
  lat?: number;
  lng?: number;
}

interface UsePlacesAutocompleteOptions {
  onSelect: (result: PlaceResult) => void;
}

/**
 * Headless hook that attaches Google Places Autocomplete to any input ref.
 * Falls back to plain text input if Google Maps API key is not configured.
 */
export function usePlacesAutocomplete({ onSelect }: UsePlacesAutocompleteOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const initializeAutocomplete = useCallback(() => {
    if (!inputRef.current || !window.google?.maps?.places) return;

    const jaipurBounds = new window.google.maps.LatLngBounds(
      new window.google.maps.LatLng(26.7, 75.5),
      new window.google.maps.LatLng(27.1, 76.0)
    );

    autocompleteRef.current = new window.google.maps.places.Autocomplete(
      inputRef.current,
      {
        bounds: jaipurBounds,
        componentRestrictions: { country: 'in' },
        fields: ['formatted_address', 'geometry', 'name'],
        types: ['establishment', 'geocode'],
      }
    );

    autocompleteRef.current.addListener('place_changed', () => {
      const place = autocompleteRef.current.getPlace();
      if (place?.geometry) {
        onSelectRef.current({
          address: place.formatted_address || place.name || '',
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        });
      } else if (place?.name) {
        onSelectRef.current({ address: place.name });
      }
    });
  }, []);

  useEffect(() => {
    if (!isGoogleMapsConfigured()) return;

    loadGoogleMapsScript()
      .then(() => initializeAutocomplete())
      .catch(() => {});

    return () => {
      if (autocompleteRef.current) {
        window.google?.maps?.event?.clearInstanceListeners?.(autocompleteRef.current);
      }
    };
  }, [initializeAutocomplete]);

  return { inputRef };
}
