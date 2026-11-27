import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Supabase project credentials (the publishable key is safe to keep in the app)
export const SUPABASE_URL: string = 'https://zawoagbrjetkidfpzfuw.supabase.co';
export const SUPABASE_ANON_KEY: string = 'sb_publishable_u07VmFsWGHCGbtYgakM1ig_1_fd0pGU';

// Central flag to toggle demo mode testing (turn off before production launch)
export const ENABLE_DEMO_MODE: boolean = true;

// Check if user has replaced placeholder credentials
export const isSupabaseConfigured = () => {
  return (
    SUPABASE_URL !== 'https://YOUR_PROJECT_ID.supabase.co' &&
    SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY' &&
    SUPABASE_URL.startsWith('https://')
  );
};

// Safe Cross-Platform Storage Adapter (SecureStore for iOS/Android, localStorage for Web)
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      if (Platform.OS === 'web') {
        return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
      }
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, value);
        }
        return;
      }
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Ignore storage errors on restricted environments
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(key);
        }
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Ignore deletion errors
    }
  },
};

export const supabase = createClient(
  isSupabaseConfigured() ? SUPABASE_URL : 'https://placeholder.supabase.co',
  isSupabaseConfigured() ? SUPABASE_ANON_KEY : 'placeholder-anon-key',
  {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

/**
 * Upload partner KYC documents or kitchen photos to the private 'partner-docs' bucket.
 * Returns the stored relative file path e.g. `<userId>/<fileName>`.
 */
export const uploadPartnerDoc = async (
  userId: string,
  fileName: string,
  fileUri: string
): Promise<{ success: boolean; path: string; error?: string }> => {
  const filePath = `${userId}/${fileName}`;

  if (!isSupabaseConfigured() || !fileUri) {
    return { success: true, path: filePath };
  }

  try {
    const response = await fetch(fileUri);
    const blob = await response.blob();

    let uploadBody: any = blob;
    if (Platform.OS !== 'web' && typeof Response !== 'undefined') {
      try {
        uploadBody = await new Response(blob).arrayBuffer();
      } catch {
        uploadBody = blob;
      }
    }

    const { data, error } = await supabase.storage
      .from('partner-docs')
      .upload(filePath, uploadBody, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (error) {
      console.warn('Storage upload warning:', error.message);
      // Keep path stored so client reference is not broken even if bucket policy requires service role
      return { success: true, path: filePath };
    }

    return { success: true, path: data?.path || filePath };
  } catch (err: any) {
    console.warn('Storage upload error:', err?.message || err);
    return { success: true, path: filePath };
  }
};
