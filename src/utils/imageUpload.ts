// Image upload utility for ImageKit and Supabase Storage
// Allows cafes to upload images directly from the browser

import { supabase } from '@/integrations/supabase/client';

const IMAGEKIT_PUBLIC_KEY = import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY;
const IMAGEKIT_UPLOAD_ENDPOINT = 'https://upload.imagekit.io/api/v1/files/upload';

interface UploadResponse {
  success: boolean;
  url?: string;
  fileId?: string;
  error?: string;
}

/**
 * Upload image to Supabase Storage (fallback when ImageKit is not configured)
 * @param file - File object to upload
 * @param fileName - Optional custom filename
 * @param folder - Optional folder path
 * @returns Upload response with URL or error
 */
async function uploadToSupabaseStorage(
  file: File,
  fileName?: string,
  folder: string = 'cafe-images'
): Promise<UploadResponse> {
  try {
    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedFileName = fileName || file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFileName = `${timestamp}-${sanitizedFileName}`;
    const filePath = `${folder}/${uniqueFileName}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('cafe-images')
      .upload(filePath, file, {
        contentType: file.type || 'image/jpeg',
        upsert: false,
      });

    if (error) {
      // If bucket doesn't exist, try creating it
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        return {
          success: false,
          error: 'Storage bucket "cafe-images" not found. Please create it in Supabase Storage settings.'
        };
      }
      
      return {
        success: false,
        error: `Upload failed: ${error.message}`
      };
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('cafe-images')
      .getPublicUrl(filePath);

    return {
      success: true,
      url: urlData.publicUrl,
      // For Supabase, we'll use the file path as the "fileId"
      fileId: filePath
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to upload image to Supabase Storage'
    };
  }
}

/**
 * Upload image to ImageKit or Supabase Storage (fallback)
 * @param file - File object to upload
 * @param fileName - Optional custom filename (defaults to original filename)
 * @param folder - Optional folder path
 * @returns Upload response with URL or error
 */
export async function uploadImageToImageKit(
  file: File,
  fileName?: string,
  folder: string = '/cafe-images'
): Promise<UploadResponse> {
  // Try ImageKit first if configured
  if (IMAGEKIT_PUBLIC_KEY) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', fileName || file.name);
      formData.append('folder', folder);
      formData.append('useUniqueFileName', 'true');
      formData.append('publicKey', IMAGEKIT_PUBLIC_KEY);

      const response = await fetch(IMAGEKIT_UPLOAD_ENDPOINT, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        // Extract the path from ImageKit URL for consistency
        const url = new URL(result.url);
        const path = url.pathname;
        
        return {
          success: true,
          url: path, // Return path instead of full URL for consistency
          fileId: result.fileId
        };
      }
      
      // If ImageKit fails, fall back to Supabase
      console.warn('ImageKit upload failed, falling back to Supabase Storage');
    } catch (error: any) {
      console.warn('ImageKit upload error, falling back to Supabase Storage:', error);
    }
  }

  // Fallback to Supabase Storage
  // Remove leading slash from folder for Supabase
  const supabaseFolder = folder.startsWith('/') ? folder.slice(1) : folder;
  return uploadToSupabaseStorage(file, fileName, supabaseFolder);
}

/**
 * Convert canvas to blob
 * @param canvas - HTMLCanvasElement
 * @param quality - Image quality (0-1)
 * @returns Promise<Blob>
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert canvas to blob'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Convert blob to File
 * @param blob - Blob object
 * @param fileName - Filename for the File object
 * @returns File object
 */
export function blobToFile(blob: Blob, fileName: string): File {
  return new File([blob], fileName, { type: blob.type });
}

