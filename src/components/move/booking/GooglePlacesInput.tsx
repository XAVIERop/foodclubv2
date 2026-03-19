import React, { useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin } from 'lucide-react';
import { isGoogleMapsConfigured, loadGoogleMapsScript } from '@/utils/googleMaps';

interface GooglePlacesInputProps {
  label: string;
  value: string;
  onChange: (address: string, lat?: number, lng?: number) => void;
  placeholder?: string;
  required?: boolean;
}

declare global {
  interface Window {
    google: any;
    initGooglePlaces: () => void;
  }
}

const GooglePlacesInput: React.FC<GooglePlacesInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Search for a location...',
  required = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);

  useEffect(() => {
    // If Google Maps is not configured, we gracefully fall back to a normal text input.
    // This supports the \"no credit card / no Maps billing\" setup while keeping the UI identical.
    if (!isGoogleMapsConfigured()) {
      console.info('[GooglePlacesInput] Google Maps API key not configured. Using plain text input without autocomplete.');
      return;
    }

    // Load Google Maps Places API script only when configured
    loadGoogleMapsScript()
      .then(() => {
        initializeAutocomplete();
      })
      .catch((error) => {
        console.warn('[GooglePlacesInput] Failed to load Google Maps script. Using plain text input.', error);
      });

    return () => {
      if (autocompleteRef.current) {
        window.google?.maps?.event?.clearInstanceListeners?.(autocompleteRef.current);
      }
    };
  }, []);

  const initializeAutocomplete = () => {
    if (!inputRef.current || !window.google?.maps?.places) return;

    // Restrict to Jaipur, India area
    const jaipurBounds = new window.google.maps.LatLngBounds(
      new window.google.maps.LatLng(26.7, 75.5), // Southwest corner
      new window.google.maps.LatLng(27.1, 76.0)  // Northeast corner
    );

    autocompleteRef.current = new window.google.maps.places.Autocomplete(
      inputRef.current,
      {
        bounds: jaipurBounds,
        componentRestrictions: { country: 'in' }, // Restrict to India
        fields: ['formatted_address', 'geometry', 'name'],
        types: ['establishment', 'geocode'], // Include both places and addresses
      }
    );

    autocompleteRef.current.addListener('place_changed', () => {
      const place = autocompleteRef.current.getPlace();

      if (place.geometry) {
        const address = place.formatted_address || place.name || value;
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();

        onChange(address, lat, lng);
      } else {
        // If no geometry, just use the address
        onChange(value);
      }
    });
  };

  const inputId = label ? label.toLowerCase().replace(/\s+/g, '-') : 'google-places-input';

  return (
    <div className="space-y-2">
      {label && (
        <Label htmlFor={inputId}>
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
      )}
      <div className="relative">
        <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#6B7280] z-10" />
        <Input
          ref={inputRef}
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="pl-11 h-12 border-[#F1F1F1] rounded-[16px] bg-white text-[15px] text-[#1F2937] placeholder:text-[#6B7280] focus:border-[#F37A24] focus:ring-2 focus:ring-[#F37A24]/20 transition-all duration-200 hover:border-[#F37A24]/50"
        />
      </div>
    </div>
  );
};

export default GooglePlacesInput;

