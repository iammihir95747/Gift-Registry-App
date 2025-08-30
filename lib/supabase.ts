// lib/supabase.ts
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Platform, AppState } from "react-native";
import * as ImagePicker from "expo-image-picker";

// --------------------
// Supabase credentials
// --------------------
const supabaseUrl = "https://hynejcpugcdaolbyrwhy.supabase.co";
const supabaseKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh5bmVqY3B1Z2NkYW9sYnlyd2h5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA3OTM0MjUsImV4cCI6MjA2NjM2OTQyNX0.-EplEXqLP85tDvInIK7iZorMiDw_nQO0L0Ugze2aLNc";

// --------------------
// Supabase client
// --------------------
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: {
    fetch: (...args) =>
      new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Request timed out")), 30000);
        fetch(...args)
          .then(resolve)
          .catch(reject)
          .finally(() => clearTimeout(timeout));
      }),
  },
});

// --------------------
// Buckets
// --------------------
export const IMAGE_BUCKETS = ["images", "event-images", "giftregistry", "event-covers", "avatars"];

// --------------------
// Upload image
// --------------------
export const uploadImageToBucket = async (bucket: string, fileName: string, file: File | Blob) => {
  if (!IMAGE_BUCKETS.includes(bucket)) return { success: false, error: "Bucket not found" };

  // Check if user is authenticated
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { success: false, error: "User not authenticated" };

  const { data, error } = await supabase.storage.from(bucket).upload(fileName, file, {
    upsert: true,
    contentType: file.type || "image/jpeg",
  });

  if (error) return { success: false, error: error.message };

  const publicUrl = supabase.storage.from(bucket).getPublicUrl(fileName).data?.publicUrl || "";
  return { success: true, data, publicUrl };
};

// --------------------
// Pick image & upload (Expo ImagePicker)
// --------------------
export const pickAndUploadImage = async (bucket: string, userId: string) => {
  if (!IMAGE_BUCKETS.includes(bucket)) return { success: false, error: "Bucket not found" };

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { success: false, error: "User not authenticated" };

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { success: false, error: "Permission denied for gallery." };

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: true,
    aspect: [1, 1],
  });

  if (result.canceled) return { success: false, error: "Image picking cancelled." };

  try {
    const asset = result.assets[0];
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    
    // For avatars, use a consistent filename structure
    const fileName = bucket === 'avatars' 
      ? `${userId}/${userId}-avatar-${Date.now()}.jpg`
      : `${userId}-${Date.now()}.jpg`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, blob, {
        cacheControl: '3600',
        upsert: true,
        contentType: 'image/jpeg',
      });

    if (error) {
      console.error('Upload error:', error);
      return { success: false, error: error.message };
    }
    
    console.log('Upload successful:', data);
    return { success: true, data: { path: fileName } };
  } catch (error) {
    console.error('Upload failed:', error);
    return { success: false, error: 'Upload failed' };
  }
};

// --------------------
// Get public URL
// --------------------
export const getPublicImageUrl = (bucket: string, path: string) => {
  if (!IMAGE_BUCKETS.includes(bucket) || !path) return null;
  
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
};

// --------------------
// Fetch images from bucket
// --------------------
export const fetchImagesWithUrls = async (bucket: string, path: string = "") => {
  if (!IMAGE_BUCKETS.includes(bucket)) return [];
  const { data, error } = await supabase.storage.from(bucket).list(path);
  if (error) {
    console.error(`Error fetching ${bucket}:`, error.message);
    return [];
  }

  return data.map((file) => ({
    name: file.name,
    url: supabase.storage.from(bucket).getPublicUrl(file.name).data?.publicUrl || "",
  }));
};

// --------------------
// Fetch all images from all buckets
// --------------------
export const fetchAllImagesWithUrls = async () => {
  const result: Record<string, { name: string; url: string }[]> = {};
  for (const bucket of IMAGE_BUCKETS) {
    result[bucket] = await fetchImagesWithUrls(bucket);
  }
  return result;
};

// --------------------
// Fetch all tables data
// --------------------
export const fetchAllTablesData = async () => {
  const tables = ["profiles", "events", "gifts", "claims", "contributions", "pending_tasks", "gift_messages"];
  const results = await Promise.all(
    tables.map(async (table) => {
      const { data, error } = await supabase.from(table).select("*");
      return { table, data: data || [], error: error?.message || null };
    })
  );

  const tablesData: Record<string, any[]> = {};
  results.forEach((r) => (tablesData[r.table] = r.data));
  return { tablesData, errors: results.filter((r) => r.error) };
};

// --------------------
// Supabase connection check
// --------------------
export const isSupabaseConfigured = () => {
  return (
    supabaseUrl.startsWith("https://") &&
    supabaseUrl.includes(".supabase.co") &&
    supabaseKey.length > 20
  );
};

export const checkSupabaseConnection = async () => {
  if (!supabaseUrl.startsWith("https://") || !supabaseUrl.includes(".supabase.co") || supabaseKey.length < 20)
    return { success: false, message: "Supabase not configured properly." };

  try {
    const { data: sessionData, error: authError } = await supabase.auth.getSession();
    if (authError) return { success: false, message: "Auth session missing! Please log in again." };

    const { error: dbError } = await supabase.from("profiles").select("*").limit(1);
    if (dbError) return { success: false, message: `DB error: ${dbError.message}` };

    return { success: true, message: "Supabase connected successfully" };
  } catch (error: any) {
    return { success: false, message: error?.message || String(error) };
  }
};

// --------------------
// Auto-refresh token on app active
// --------------------
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
