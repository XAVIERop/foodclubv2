/**
 * Utility functions to remove white/light backgrounds from images
 * Uses CSS filters and canvas processing for background removal
 */

import React from 'react';

/**
 * Remove white background from an image using canvas processing
 * This function processes the image pixel by pixel to make white/light areas transparent
 * 
 * @param imageSrc - Source URL of the image
 * @param threshold - Brightness threshold (0-255, default 240) - pixels brighter than this become transparent
 * @param tolerance - Color tolerance for white detection (0-100, default 10)
 * @returns Promise<string> - Data URL of the processed image with transparent background
 */
export async function removeWhiteBackground(
  imageSrc: string,
  threshold: number = 240,
  tolerance: number = 10
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // Allow CORS for external images
    
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }
        
        canvas.width = img.width;
        canvas.height = img.height;
        
        // Draw the original image
        ctx.drawImage(img, 0, 0);
        
        // Get image data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Process each pixel
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          
          // Calculate brightness
          const brightness = (r + g + b) / 3;
          
          // Check if pixel is white/light (within tolerance)
          const isWhite = 
            brightness >= threshold &&
            Math.abs(r - g) < tolerance &&
            Math.abs(g - b) < tolerance &&
            Math.abs(r - b) < tolerance;
          
          // Make white pixels transparent
          if (isWhite) {
            data[i + 3] = 0; // Set alpha to 0 (transparent)
          }
        }
        
        // Put processed data back
        ctx.putImageData(imageData, 0, 0);
        
        // Convert to data URL
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl);
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = imageSrc;
  });
}

/**
 * Apply CSS filters to help remove white backgrounds
 * This is a lighter-weight approach that doesn't require canvas processing
 * Works well for images with white backgrounds on light-colored page backgrounds
 * 
 * @param element - HTMLImageElement to apply filters to
 */
export function applyBackgroundRemovalFilters(element: HTMLImageElement) {
  // Use CSS filters to help with white background removal
  // mix-blend-mode: multiply makes white areas transparent on light backgrounds
  element.style.filter = 'contrast(1.05)';
  element.style.mixBlendMode = 'multiply';
}

/**
 * Remove CSS filters (revert to original)
 */
export function removeBackgroundRemovalFilters(element: HTMLImageElement) {
  element.style.filter = '';
  element.style.mixBlendMode = '';
}

