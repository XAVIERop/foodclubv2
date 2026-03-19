// Cafe Image Helper
// Centralized utility for getting cafe images with ImageKit support

import { getImageUrl } from './imageSource';

interface Cafe {
  name?: string;
  image_url?: string | null;
}

/**
 * Get cafe image URL with ImageKit support
 * Priority:
 * 1. Database image_url (if it's already an ImageKit URL or full URL)
 * 2. Fallback to default menu hero image
 */
export function getCafeImage(cafe: Cafe | null | undefined): string {
  if (!cafe) {
    return getImageUrl('/menu_hero.png') || '/menu_hero.png';
  }

  // First priority: Use database image_url if available
  if (cafe.image_url) {
    // If it's already a full URL (ImageKit or other), return as-is
    if (cafe.image_url.startsWith('http://') || cafe.image_url.startsWith('https://')) {
      return cafe.image_url;
    }
    // If it's a local path, convert to ImageKit URL
    return getImageUrl(cafe.image_url) || cafe.image_url;
  }

  // Fallback: Default menu hero image
  return getImageUrl('/menu_hero.png') || '/menu_hero.png';
}

/**
 * Get cafe logo URL with ImageKit support
 * Similar to getCafeImage but for logos
 */
export function getCafeLogo(cafe: Cafe | null | undefined): string {
  if (!cafe) {
    return getImageUrl('/placeholder.svg') || '/placeholder.svg';
  }

  // Use same logic as getCafeImage
  return getCafeImage(cafe);
}



