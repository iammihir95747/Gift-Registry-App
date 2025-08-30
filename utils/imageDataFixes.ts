// Image Data Structure Fixes
import { supabase } from '@/lib/supabase';

// Standardized image field interface
export interface StandardizedImageFields {
  imageUrl?: string;  // Primary field name
  image?: string;     // Legacy support
  coverImageUrl?: string;
  avatar?: string;
}

// Centralized image URL construction
export const constructImageUrl = (bucket: string, filename?: string): string | null => {
  if (!filename) return null;
  
  // If already a full URL, return as-is
  if (filename.startsWith('http')) return filename;
  
  // Construct URL using environment variable or fallback
  const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://hynejcpugcdaolbyrwhy.supabase.co';
  return `${baseUrl}/storage/v1/object/public/${bucket}/${filename}`;
};

// Sanitize user input for logging (fixes CWE-117)
export const sanitizeForLog = (input: string): string => {
  return input.replace(/[\r\n\t]/g, '_').substring(0, 100);
};

// Validate image filename (fixes CWE-22)
export const validateImageFilename = (filename: string): boolean => {
  // Prevent path traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return false;
  }
  
  // Only allow image extensions
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  const extension = filename.toLowerCase().substring(filename.lastIndexOf('.'));
  return allowedExtensions.includes(extension);
};

// Batch image loading utility
export const loadImagesInBatch = async (imageRequests: Array<{bucket: string, filename: string}>): Promise<Array<{filename: string, url: string | null}>> => {
  return Promise.all(
    imageRequests.map(async ({bucket, filename}) => ({
      filename,
      url: constructImageUrl(bucket, filename)
    }))
  );
};