import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured, ENABLE_DEMO_MODE, uploadPartnerDoc } from '../api/supabase';
import {
  UserProfile,
  UserRole,
  VehicleType,
  CustomerSignupData,
  CookSignupData,
  DeliverySignupData,
} from '../types';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

interface AuthContextType {
  profile: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isDemoMode: boolean;
  sendOtp: (phone: string) => Promise<{ success: boolean; message?: string }>;
  verifyOtp: (phone: string, token: string) => Promise<{ success: boolean; message?: string }>;
  registerCustomer: (data: CustomerSignupData) => Promise<{ success: boolean; message?: string }>;
  registerCook: (data: CookSignupData) => Promise<{ success: boolean; message?: string }>;
  registerDelivery: (data: DeliverySignupData) => Promise<{ success: boolean; message?: string }>;
  selectRole: (
    role: UserRole,
    details?: { full_name?: string; vehicle?: VehicleType }
  ) => Promise<{ success: boolean; message?: string }>;
  approvePartner: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfileLocation: (
    lat: number,
    lng: number,
    address: string,
    areaName: string,
    city: string
  ) => Promise<void>;
  demoLogin: (customRole?: UserRole, verified?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const DEMO_STORAGE_KEY = 'foodrelay_demo_profile';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // Restore session or stored demo user on app load
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        if (isSupabaseConfigured()) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            await fetchProfile(session.user.id, session.user.phone || '');
            return;
          }
        }

        // Check local demo profile if demo mode is allowed
        if (ENABLE_DEMO_MODE) {
          let savedDemo: string | null = null;
          if (Platform.OS === 'web') {
            savedDemo = typeof localStorage !== 'undefined' ? localStorage.getItem(DEMO_STORAGE_KEY) : null;
          } else {
            savedDemo = await SecureStore.getItemAsync(DEMO_STORAGE_KEY);
          }

          if (savedDemo) {
            const parsed = JSON.parse(savedDemo);
            setProfile(parsed);
            setIsDemoMode(true);
          }
        }
      } catch (err) {
        console.warn('Auth initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    // Listen to Supabase auth state change if configured
    if (isSupabaseConfigured()) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          if (event === 'SIGNED_IN' && session?.user) {
            await fetchProfile(session.user.id, session.user.phone || '');
          } else if (event === 'SIGNED_OUT') {
            setProfile(null);
            setIsDemoMode(false);
          }
        }
      );
      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const fetchProfile = async (userId: string, phone: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.warn('Profile fetch error:', error.message);
      }

      if (data) {
        // Map table fields to UserProfile
        const mapped: UserProfile = {
          id: data.id,
          phone: data.phone || phone,
          role: data.role as UserRole || null,
          full_name: data.full_name || '',
          avatar_url: data.avatar_url,
          city: data.city || 'Bengaluru',
          is_verified: data.is_verified ?? false,
          bio: data.bio,
          speciality: data.speciality,
          address: data.address || data.delivery_address || '',
          delivery_address: data.address || data.delivery_address || '',
          lat: data.lat ?? data.latitude,
          lng: data.lng ?? data.longitude,
          latitude: data.lat ?? data.latitude,
          longitude: data.lng ?? data.longitude,
          area_name: data.area_name,
          vehicle: data.vehicle as VehicleType,
        };
        setProfile(mapped);
      } else {
        // Brand new user without a profile row or without a role yet
        const newProfile: UserProfile = {
          id: userId,
          phone: phone,
          role: null,
          full_name: '',
          city: 'Bengaluru',
          is_verified: false,
        };
        setProfile(newProfile);
      }
    } catch (err) {
      console.warn('Failed to load profile:', err);
    }
  };

  const refreshProfile = async () => {
    if (!profile) return;
    if (isSupabaseConfigured() && !isDemoMode) {
      await fetchProfile(profile.id, profile.phone);
    }
  };

  const saveLocalDemoProfile = async (prof: UserProfile | null) => {
    if (!ENABLE_DEMO_MODE) return;
    const value = prof ? JSON.stringify(prof) : null;
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        if (value) localStorage.setItem(DEMO_STORAGE_KEY, value);
        else localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    } else {
      if (value) await SecureStore.setItemAsync(DEMO_STORAGE_KEY, value);
      else await SecureStore.deleteItemAsync(DEMO_STORAGE_KEY);
    }
  };

  // 1. One Entry Flow: Send OTP via mobile number
  const sendOtp = async (phone: string): Promise<{ success: boolean; message?: string }> => {
    const cleaned = phone.replace(/\D/g, '');
    const formattedPhone = cleaned.startsWith('91') && cleaned.length === 12
      ? `+${cleaned}`
      : `+91${cleaned.slice(-10)}`;

    if (cleaned.length !== 10 && cleaned.length !== 12) {
      return { success: false, message: 'Please enter a valid 10-digit Indian mobile number.' };
    }

    if (ENABLE_DEMO_MODE && !isSupabaseConfigured()) {
      return {
        success: true,
        message: 'Demo Mode: OTP sent! Use test code "123456" to verify.',
      };
    }

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });

      if (error) {
        // Rate limiting or invalid phone formatting
        if (error.message?.toLowerCase().includes('rate') || error.status === 429) {
          return {
            success: false,
            message: 'Too many attempts. Please wait a few minutes before trying again.',
          };
        }
        return { success: false, message: error.message };
      }
      return { success: true };
    } catch (err: any) {
      if (ENABLE_DEMO_MODE) {
        return {
          success: true,
          message: 'Demo Fallback: Network unconfigured. Use test code 123456.',
        };
      }
      return { success: false, message: err?.message || 'Failed to send OTP. Please check your connection.' };
    }
  };

  // 2. Verify OTP with specific error handling
  const verifyOtp = async (
    phone: string,
    token: string
  ): Promise<{ success: boolean; message?: string }> => {
    const cleaned = phone.replace(/\D/g, '');
    const formattedPhone = cleaned.startsWith('91') && cleaned.length === 12
      ? `+${cleaned}`
      : `+91${cleaned.slice(-10)}`;
    const trimmedToken = token.trim();

    // In Demo Mode, permit test code '123456'
    if (ENABLE_DEMO_MODE && (trimmedToken === '123456' || !isSupabaseConfigured())) {
      const demoUser: UserProfile = {
        id: 'demo-user-phone-' + cleaned.slice(-4),
        phone: formattedPhone,
        role: null, // Routing will take them to ChooseRoleScreen
        full_name: '',
        city: 'Bengaluru',
        is_verified: false,
      };
      setProfile(demoUser);
      setIsDemoMode(true);
      await saveLocalDemoProfile(demoUser);
      return { success: true };
    }

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: trimmedToken,
        type: 'sms',
      });

      if (error) {
        const msg = error.message?.toLowerCase() || '';
        if (msg.includes('expired')) {
          return { success: false, message: 'This code has expired. Please request a new OTP.' };
        }
        if (msg.includes('invalid') || msg.includes('token') || msg.includes('wrong') || msg.includes('code')) {
          return { success: false, message: 'Invalid verification code. Please check and try again.' };
        }
        if (msg.includes('rate') || msg.includes('attempts') || error.status === 429) {
          return { success: false, message: 'Too many attempts. Please wait a few minutes before trying again.' };
        }
        return { success: false, message: error.message };
      }

      if (data.user) {
        await fetchProfile(data.user.id, formattedPhone);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Verification failed. Please try again.' };
    }
  };

  // Customer Signup: saves full_name, address, coordinates to profiles with role 'customer'
  const registerCustomer = async (data: CustomerSignupData): Promise<{ success: boolean; message?: string }> => {
    if (!profile) return { success: false, message: 'No active session' };

    const updatedProfile: UserProfile = {
      ...profile,
      role: 'customer',
      full_name: data.full_name.trim(),
      address: data.address.trim(),
      delivery_address: data.address.trim(),
      lat: data.lat,
      lng: data.lng,
      latitude: data.lat,
      longitude: data.lng,
      city: data.city || profile.city || 'Bengaluru',
      area_name: data.area_name,
      diet_preference: data.diet_preference,
      is_verified: true, // Customers do not require partner audit
    };

    setProfile(updatedProfile);

    if (isDemoMode || !isSupabaseConfigured()) {
      await saveLocalDemoProfile(updatedProfile);
      return { success: true };
    }

    try {
      const { error } = await supabase.from('profiles').upsert({
        id: profile.id,
        phone: profile.phone,
        role: 'customer',
        full_name: updatedProfile.full_name,
        address: updatedProfile.address,
        lat: data.lat,
        lng: data.lng,
        city: updatedProfile.city,
        is_verified: true,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        console.warn('Customer upsert error:', error.message);
      }
      return { success: true };
    } catch (err: any) {
      console.warn('Customer signup error:', err);
      return { success: true };
    }
  };

  // Cook Signup: saves profile with role 'cook' (is_verified: false) and inserts into cook_details
  const registerCook = async (data: CookSignupData): Promise<{ success: boolean; message?: string }> => {
    if (!profile) return { success: false, message: 'No active session' };

    // Upload kitchen photo to partner-docs private bucket at <user-id>/kitchen.jpg
    let photoPath = `${profile.id}/kitchen.jpg`;
    if (data.kitchen_photo_uri) {
      const uploadRes = await uploadPartnerDoc(profile.id, 'kitchen.jpg', data.kitchen_photo_uri);
      if (uploadRes.path) {
        photoPath = uploadRes.path;
      }
    }

    const updatedProfile: UserProfile = {
      ...profile,
      role: 'cook',
      full_name: data.full_name.trim(),
      address: data.kitchen_address.trim(),
      lat: data.lat,
      lng: data.lng,
      latitude: data.lat,
      longitude: data.lng,
      speciality: data.speciality.trim(),
      is_verified: false, // Strictly false until verified by admin
    };

    setProfile(updatedProfile);

    if (isDemoMode || !isSupabaseConfigured()) {
      await saveLocalDemoProfile(updatedProfile);
      return { success: true };
    }

    try {
      // 1. Upsert profile with role 'cook'
      const { error: profError } = await supabase.from('profiles').upsert({
        id: profile.id,
        phone: profile.phone,
        role: 'cook',
        full_name: updatedProfile.full_name,
        address: updatedProfile.address,
        lat: data.lat,
        lng: data.lng,
        is_verified: false,
        updated_at: new Date().toISOString(),
      });

      if (profError) {
        console.warn('Cook profile upsert error:', profError.message);
      }

      // 2. Upsert into cook_details
      const { error: cookError } = await supabase.from('cook_details').upsert({
        cook_id: profile.id,
        kitchen_name: data.kitchen_name.trim(),
        fssai_number: data.fssai_number.trim(),
        speciality: data.speciality.trim(),
        kitchen_photo_path: photoPath,
        created_at: new Date().toISOString(),
      });

      if (cookError) {
        console.warn('Cook details upsert error:', cookError.message);
      }

      return { success: true };
    } catch (err: any) {
      console.warn('Cook signup error:', err);
      return { success: true };
    }
  };

  // Delivery Partner Signup: saves profile with role 'delivery' (is_verified: false) and inserts into delivery_details
  const registerDelivery = async (data: DeliverySignupData): Promise<{ success: boolean; message?: string }> => {
    if (!profile) return { success: false, message: 'No active session' };

    const isCycle = data.vehicle_type === 'Cycle';
    let licencePhotoPath: string | null = null;

    if (!isCycle && data.licence_photo_uri) {
      const uploadRes = await uploadPartnerDoc(profile.id, 'licence.jpg', data.licence_photo_uri);
      licencePhotoPath = uploadRes.path || `${profile.id}/licence.jpg`;
    }

    const updatedProfile: UserProfile = {
      ...profile,
      role: 'delivery',
      full_name: data.full_name.trim(),
      vehicle: data.vehicle_type,
      is_verified: false, // Strictly false until verified by admin
    };

    setProfile(updatedProfile);

    if (isDemoMode || !isSupabaseConfigured()) {
      await saveLocalDemoProfile(updatedProfile);
      return { success: true };
    }

    try {
      // 1. Upsert profile with role 'delivery'
      const { error: profError } = await supabase.from('profiles').upsert({
        id: profile.id,
        phone: profile.phone,
        role: 'delivery',
        full_name: updatedProfile.full_name,
        vehicle: data.vehicle_type,
        is_verified: false,
        updated_at: new Date().toISOString(),
      });

      if (profError) {
        console.warn('Delivery profile upsert error:', profError.message);
      }

      // 2. Upsert into delivery_details
      const { error: deliveryError } = await supabase.from('delivery_details').upsert({
        partner_id: profile.id,
        dob: data.dob.toISOString().split('T')[0],
        vehicle_type: data.vehicle_type,
        vehicle_number: isCycle ? null : data.vehicle_number?.toUpperCase().trim() || null,
        licence_number: isCycle ? null : data.licence_number?.trim() || null,
        licence_expiry: isCycle ? null : data.licence_expiry?.toISOString().split('T')[0] || null,
        licence_photo_path: isCycle ? null : licencePhotoPath,
        emergency_contact: data.emergency_contact.trim(),
        consent_given: data.consent_given,
        created_at: new Date().toISOString(),
      });

      if (deliveryError) {
        console.warn('Delivery details upsert error:', deliveryError.message);
      }

      return { success: true };
    } catch (err: any) {
      console.warn('Delivery signup error:', err);
      return { success: true };
    }
  };

  // Backward-compatible selectRole helper
  const selectRole = async (
    role: UserRole,
    details?: { full_name?: string; vehicle?: VehicleType }
  ): Promise<{ success: boolean; message?: string }> => {
    if (!profile) return { success: false, message: 'No active user' };

    const isDelivery = role === 'delivery' || role === 'delivery_partner';
    const updatedProfile: UserProfile = {
      ...profile,
      role,
      full_name: details?.full_name?.trim() || profile.full_name || (isDelivery ? 'Delivery Partner' : 'Foodie'),
      vehicle: details?.vehicle || (isDelivery ? 'Bike' : undefined),
      is_verified: isDelivery ? false : (role === 'cook' ? false : true),
    };

    setProfile(updatedProfile);

    if (isDemoMode || !isSupabaseConfigured()) {
      await saveLocalDemoProfile(updatedProfile);
      return { success: true };
    }

    try {
      await supabase.from('profiles').upsert({
        id: profile.id,
        phone: profile.phone,
        role: role,
        full_name: updatedProfile.full_name,
        vehicle: updatedProfile.vehicle,
        city: profile.city || 'Bengaluru',
        is_verified: updatedProfile.is_verified,
        updated_at: new Date().toISOString(),
      });
      return { success: true };
    } catch {
      return { success: true };
    }
  };

  const approvePartner = async () => {
    if (!profile) return;
    const updated: UserProfile = {
      ...profile,
      is_verified: true,
    };
    setProfile(updated);
    await saveLocalDemoProfile(updated);

    if (isSupabaseConfigured() && !isDemoMode) {
      try {
        await supabase
          .from('profiles')
          .update({ is_verified: true, updated_at: new Date().toISOString() })
          .eq('id', profile.id);
      } catch (e) {
        // ignore
      }
    }
  };

  const updateProfileLocation = async (
    lat: number,
    lng: number,
    address: string,
    areaName: string,
    city: string
  ) => {
    if (!profile) return;
    const updated: UserProfile = {
      ...profile,
      latitude: lat,
      longitude: lng,
      lat: lat,
      lng: lng,
      address: address,
      delivery_address: address,
      area_name: areaName,
      city: city || profile.city || 'Bengaluru',
    };
    setProfile(updated);
    await saveLocalDemoProfile(updated);

    if (isSupabaseConfigured() && !isDemoMode) {
      try {
        await supabase
          .from('profiles')
          .update({
            address: address,
            lat: lat,
            lng: lng,
            city: city || profile.city,
            updated_at: new Date().toISOString(),
          })
          .eq('id', profile.id);
      } catch (err) {
        // ignore
      }
    }
  };

  const demoLogin = async (customRole?: UserRole, verified: boolean = true) => {
    if (!ENABLE_DEMO_MODE) return;

    let demoUser: UserProfile;

    if (customRole === 'cook') {
      demoUser = {
        id: 'cook_sunita',
        phone: '+91 98765 43210',
        role: 'cook',
        full_name: 'Sunita Rao (Home Chef)',
        city: 'Indiranagar, Bengaluru',
        is_verified: verified,
        speciality: 'Authentic Karnataka & Udupi Meals',
        latitude: 12.9784,
        longitude: 77.6408,
        lat: 12.9784,
        lng: 77.6408,
      };
    } else if (customRole === 'delivery' || customRole === 'delivery_partner') {
      demoUser = {
        id: 'partner_ramesh',
        phone: '+91 98765 99887',
        role: 'delivery',
        full_name: 'Ramesh Kumar (Partner)',
        city: 'Indiranagar, Bengaluru',
        is_verified: verified,
        vehicle: 'Bike',
        latitude: 12.9750,
        longitude: 77.6380,
        lat: 12.9750,
        lng: 77.6380,
      };
    } else {
      demoUser = {
        id: 'demo-user-101',
        phone: '+91 98765 43210',
        role: customRole ?? null,
        full_name: 'Aarav Sharma',
        city: 'Indiranagar, Bengaluru',
        is_verified: true,
      };
    }

    setProfile(demoUser);
    setIsDemoMode(true);
    await saveLocalDemoProfile(demoUser);
  };

  const signOut = async () => {
    try {
      if (isSupabaseConfigured()) {
        await supabase.auth.signOut();
      }
      await saveLocalDemoProfile(null);
    } catch (err) {
      console.warn('Sign out error:', err);
    } finally {
      setProfile(null);
      setIsDemoMode(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        role: profile?.role ?? null,
        isLoading,
        isDemoMode,
        sendOtp,
        verifyOtp,
        registerCustomer,
        registerCook,
        registerDelivery,
        selectRole,
        approvePartner,
        refreshProfile,
        updateProfileLocation,
        demoLogin,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
