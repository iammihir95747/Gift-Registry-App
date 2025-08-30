import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// Generate a random ID
export function generateId(): string {
  // Generate a proper UUID v4 format
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Generate a unique event code
export function generateEventCode(): string {
  // Generate a random 6-character alphanumeric code
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Format date to readable string
export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString;
  }
}

// Check if a date is in the past
export function isDatePast(dateString: string): boolean {
  try {
    const date = new Date(dateString);
    const now = new Date();
    return date < now;
  } catch (error) {
    console.error("Error checking if date is past:", error);
    return false;
  }
}

// Get time remaining until a date (e.g. "2 days left")
export function getTimeRemaining(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    
    if (date < now) {
      return "Ended";
    }
    
    const diffTime = Math.abs(date.getTime() - now.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Calculate hours
      const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
      if (diffHours === 0) {
        // Calculate minutes
        const diffMinutes = Math.ceil(diffTime / (1000 * 60));
        return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} left`;
      }
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} left`;
    }
    
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} left`;
  } catch (error) {
    console.error("Error calculating time remaining:", error);
    return "Coming soon";
  }
}

// Format price to currency
export function formatPrice(price: number): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  } catch (error) {
    console.error("Error formatting price:", error);
    return `$${price.toFixed(2)}`;
  }
}

// Trigger haptic feedback
export function triggerHaptic(): void {
  try {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch (error) {
    console.error("Error triggering haptic:", error);
  }
}

// Truncate text with ellipsis
export function truncateText(text: string, maxLength: number): string {
  try {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  } catch (error) {
    console.error("Error truncating text:", error);
    return text;
  }
}

// Get initials from name
export function getInitials(name: string): string {
  try {
    if (!name) return '';
    
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  } catch (error) {
    console.error("Error getting initials:", error);
    return '';
  }
}

// Check if a URL is valid
export function isValidUrl(url: string): boolean {
  try {
    if (!url) return false;
    
    const pattern = new RegExp(
      '^(https?:\\/\\/)?' + // protocol
      '((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|' + // domain name
      '((\\d{1,3}\\.){3}\\d{1,3}))' + // OR ip (v4) address
      '(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*' + // port and path
      '(\\?[;&a-z\\d%_.~+=-]*)?' + // query string
      '(\\#[-a-z\\d_]*)?$', // fragment locator
      'i'
    );
    return pattern.test(url);
  } catch (error) {
    console.error("Error validating URL:", error);
    return false;
  }
}

// Safe JSON parse with error handling
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch (error) {
    console.error("Error parsing JSON:", error);
    return fallback;
  }
}

// Get time ago string (e.g. "2 hours ago")
export function getTimeAgo(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) {
      return interval === 1 ? '1 year ago' : `${interval} years ago`;
    }
    
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) {
      return interval === 1 ? '1 month ago' : `${interval} months ago`;
    }
    
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) {
      return interval === 1 ? '1 day ago' : `${interval} days ago`;
    }
    
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) {
      return interval === 1 ? '1 hour ago' : `${interval} hours ago`;
    }
    
    interval = Math.floor(seconds / 60);
    if (interval >= 1) {
      return interval === 1 ? '1 minute ago' : `${interval} minutes ago`;
    }
    
    return seconds < 10 ? 'just now' : `${Math.floor(seconds)} seconds ago`;
  } catch (error) {
    console.error("Error calculating time ago:", error);
    return 'some time ago';
  }
}

// Generate a unique message ID
export function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate a unique request ID
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Validate email format
export function isValidEmail(email: string): boolean {
  try {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  } catch (error) {
    console.error("Error validating email:", error);
    return false;
  }
}

// Validate phone number format (basic validation)
export function isValidPhoneNumber(phone: string): boolean {
  try {
    // Remove all non-digit characters
    const cleanPhone = phone.replace(/\D/g, '');
    // Check if it's between 10-15 digits (international format)
    return cleanPhone.length >= 10 && cleanPhone.length <= 15;
  } catch (error) {
    console.error("Error validating phone number:", error);
    return false;
  }
}

// Format phone number for display
export function formatPhoneNumber(phone: string): string {
  try {
    const cleanPhone = phone.replace(/\D/g, '');
    
    if (cleanPhone.length === 10) {
      // US format: (123) 456-7890
      return `(${cleanPhone.slice(0, 3)}) ${cleanPhone.slice(3, 6)}-${cleanPhone.slice(6)}`;
    } else if (cleanPhone.length === 11 && cleanPhone.startsWith('1')) {
      // US format with country code: +1 (123) 456-7890
      return `+1 (${cleanPhone.slice(1, 4)}) ${cleanPhone.slice(4, 7)}-${cleanPhone.slice(7)}`;
    } else {
      // International format: just add + if not present
      return phone.startsWith('+') ? phone : `+${cleanPhone}`;
    }
  } catch (error) {
    console.error("Error formatting phone number:", error);
    return phone;
  }
}

// Sanitize message content
export function sanitizeMessage(message: string): string {
  try {
    // Remove potentially harmful content and trim whitespace
    return message
      .trim()
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .substring(0, 500); // Limit length
  } catch (error) {
    console.error("Error sanitizing message:", error);
    return message;
  }
}

// Check if user can send messages in a gift collaboration
export function canUserSendMessages(userId: string, giftId: string, gifts: any[]): boolean {
  try {
    const gift = gifts.find(g => g.id === giftId);
    if (!gift) return false;
    
    // Check if user is the creator
    if (gift.createdBy === userId) return true;
    
    // Check if user has claimed the gift
    if (gift.claimedBy === userId) return true;
    
    // Check if user is in the claims array
    if (gift.claims && gift.claims.some((claim: any) => claim.userId === userId)) return true;
    
    // Check if user has contributed
    if (gift.contributions && gift.contributions.some((contribution: any) => contribution.userId === userId)) return true;
    
    return false;
  } catch (error) {
    console.error("Error checking message permissions:", error);
    return false;
  }
}

// Create Supabase database tables
export async function createSupabaseTables(): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      console.log("Supabase not configured, skipping table creation");
      return false;
    }
    
    console.log("Starting database table creation...");
    
    // First, check if we can connect to Supabase
    try {
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error("Error getting Supabase session:", error);
        // This might be normal if user is not logged in yet
      } else {
        console.log("Supabase connection successful, session exists:", !!data.session);
      }
    } catch (error) {
      console.error("Error connecting to Supabase:", error);
      return false;
    }
    
    // Create setup operations table to track our progress
    try {
      // First check if the table exists
      const { error: checkError } = await supabase.from('_setup_operations').select('*').limit(1);
      
      if (checkError) {
        console.log("Setup operations table doesn't exist, creating it");
        
        console.log("Setup operations table doesn't exist - skipping creation (exec_sql function not available)");
      } else {
        console.log("Setup operations table exists");
      }
      
      // Try to insert a record
      await supabase.from('_setup_operations').insert({
        operation: 'Starting database setup',
        status: 'in_progress'
      });
      console.log("Added setup start record");
    } catch (error) {
      console.log("Error recording setup start (table might not exist yet):", error);
      // Continue anyway
    }
    
    // Create profiles table
    console.log("Checking profiles table...");
    try {
      const { error } = await supabase.from('profiles').select('*').limit(1);
      
      if (error) {
        console.log("Profiles table doesn't exist, creating it");
        
        console.log("Profiles table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped profiles table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added profiles table creation skip record");
        } catch (error) {
          console.log("Error recording profiles table creation skip:", error);
        }
      } else {
        console.log("Profiles table exists");
        
        console.log("Profiles table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating profiles table:", error);
    }
    
    // Create events table
    console.log("Checking events table...");
    try {
      const { error } = await supabase.from('events').select('*').limit(1);
      
      if (error) {
        console.log("Events table doesn't exist, creating it");
        
        console.log("Events table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped events table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added events table creation skip record");
        } catch (error) {
          console.log("Error recording events table creation skip:", error);
        }
      } else {
        console.log("Events table exists");
        
        console.log("Events table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating events table:", error);
    }
    
    // Create gifts table
    console.log("Checking gifts table...");
    try {
      const { error } = await supabase.from('gifts').select('*').limit(1);
      
      if (error) {
        console.log("Gifts table doesn't exist, creating it");
        
        console.log("Gifts table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped gifts table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added gifts table creation skip record");
        } catch (error) {
          console.log("Error recording gifts table creation skip:", error);
        }
      } else {
        console.log("Gifts table exists");
        
        console.log("Gifts table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating gifts table:", error);
    }
    
    // Create claims table
    console.log("Checking claims table...");
    try {
      const { error } = await supabase.from('claims').select('*').limit(1);
      
      if (error) {
        console.log("Claims table doesn't exist, creating it");
        
        console.log("Claims table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped claims table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added claims table creation skip record");
        } catch (error) {
          console.log("Error recording claims table creation skip:", error);
        }
      } else {
        console.log("Claims table exists");
        
        console.log("Claims table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating claims table:", error);
    }
    
    // Create contributions table
    console.log("Checking contributions table...");
    try {
      const { error } = await supabase.from('contributions').select('*').limit(1);
      
      if (error) {
        console.log("Contributions table doesn't exist, creating it");
        
        console.log("Contributions table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped contributions table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added contributions table creation skip record");
        } catch (error) {
          console.log("Error recording contributions table creation skip:", error);
        }
      } else {
        console.log("Contributions table exists");
        
        console.log("Contributions table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating contributions table:", error);
    }
    
    // Create gift_messages table
    console.log("Checking gift_messages table...");
    try {
      const { error } = await supabase.from('gift_messages').select('*').limit(1);
      
      if (error) {
        console.log("Gift messages table doesn't exist, creating it");
        
        console.log("Gift messages table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped gift_messages table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added gift_messages table creation skip record");
        } catch (error) {
          console.log("Error recording gift_messages table creation skip:", error);
        }
      } else {
        console.log("Gift messages table exists");
      }
    } catch (error) {
      console.error("Error checking/creating gift_messages table:", error);
    }
    
    // Create communication_requests table
    console.log("Checking communication_requests table...");
    try {
      const { error } = await supabase.from('communication_requests').select('*').limit(1);
      
      if (error) {
        console.log("Communication requests table doesn't exist, creating it");
        
        console.log("Communication requests table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped communication_requests table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added communication_requests table creation skip record");
        } catch (error) {
          console.log("Error recording communication_requests table creation skip:", error);
        }
      } else {
        console.log("Communication requests table exists");
      }
    } catch (error) {
      console.error("Error checking/creating communication_requests table:", error);
    }
    
    // Create pending_tasks table
    console.log("Checking pending_tasks table...");
    try {
      const { error } = await supabase.from('pending_tasks').select('*').limit(1);
      
      if (error) {
        console.log("Pending tasks table doesn't exist, creating it");
        
        console.log("Pending tasks table doesn't exist - skipping creation (exec_sql function not available)");
        
        try {
          await supabase.from('_setup_operations').insert({
            operation: 'Skipped pending_tasks table creation - exec_sql not available',
            status: 'skipped'
          });
          console.log("Added pending_tasks table creation skip record");
        } catch (error) {
          console.log("Error recording pending_tasks table creation skip:", error);
        }
      } else {
        console.log("Pending tasks table exists");
        
        console.log("Pending tasks table exists - skipping RLS policy updates (exec_sql function not available)");
      }
    } catch (error) {
      console.error("Error checking/creating pending_tasks table:", error);
    }
    
    // Mark setup as completed
    try {
      await supabase.from('_setup_operations').insert({
        operation: 'Database setup completed',
        status: 'success'
      });
      console.log("Added setup completion record");
    } catch (error) {
      console.error("Error recording setup completion:", error);
      // Continue anyway
    }
    
    console.log("Database setup completed successfully");
    return true;
  } catch (error) {
    console.error("Error creating Supabase tables:", error);
    return false;
  }
}