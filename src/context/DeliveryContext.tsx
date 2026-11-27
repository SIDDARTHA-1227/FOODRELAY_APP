import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Order, OrderStatus, DeliveryLocation } from '../types';
import { supabase, isSupabaseConfigured } from '../api/supabase';
import { useAuth } from './AuthContext';
import { useOrders } from './OrderContext';
import { useLocation } from './LocationContext';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DELIVERY_ONLINE_KEY = '@foodrelay_delivery_online_v1';
const COMPLETED_DELIVERIES_KEY = '@foodrelay_completed_deliveries_v1';

interface DeliveryContextType {
  isOnline: boolean;
  setIsOnline: (online: boolean) => Promise<void>;
  availableOrders: Order[];
  activeDelivery: Order | null;
  completedDeliveries: Order[];
  totalEarnings: number;
  isLoading: boolean;
  claimOrder: (orderId: string) => Promise<{ success: boolean; message?: string }>;
  updateStatus: (orderId: string, status: 'picked_up' | 'delivered') => Promise<{ success: boolean; message?: string }>;
  refreshAvailableOrders: () => Promise<void>;
  currentLocation: { lat: number; lng: number; heading: number } | null;
}

const DeliveryContext = createContext<DeliveryContextType>({} as DeliveryContextType);

export const DeliveryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const { orders, refreshOrders } = useOrders();
  const { latitude, longitude } = useLocation();

  const [isOnline, setIsOnlineState] = useState<boolean>(true);
  const [activeDelivery, setActiveDelivery] = useState<Order | null>(null);
  const [completedDeliveries, setCompletedDeliveries] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number; heading: number } | null>(null);

  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);

  // 1. Load initial online state & completed deliveries from AsyncStorage
  useEffect(() => {
    const loadStorage = async () => {
      try {
        const [savedOnline, savedCompleted] = await Promise.all([
          AsyncStorage.getItem(DELIVERY_ONLINE_KEY),
          AsyncStorage.getItem(COMPLETED_DELIVERIES_KEY),
        ]);
        if (savedOnline !== null) {
          setIsOnlineState(savedOnline === 'true');
        }
        if (savedCompleted) {
          setCompletedDeliveries(JSON.parse(savedCompleted));
        }
      } catch (err) {
        console.warn('Failed to load delivery storage:', err);
      }
    };
    loadStorage();
  }, []);

  const setIsOnline = async (online: boolean) => {
    setIsOnlineState(online);
    try {
      await AsyncStorage.setItem(DELIVERY_ONLINE_KEY, online ? 'true' : 'false');
    } catch (e) {
      // ignore
    }
  };

  // 2. Identify available orders and active delivery from orders pool
  const availableOrders = orders.filter(
    (o) => o.status === 'ready' && (!o.delivery_partner_id || o.delivery_partner_id === '')
  );

  useEffect(() => {
    // Check if current partner has an ongoing active order
    const partnerId = profile?.id || 'partner_ramesh';
    const myActive = orders.find(
      (o) =>
        o.delivery_partner_id === partnerId &&
        (o.status === 'ready' || o.status === 'picked_up')
    );
    setActiveDelivery(myActive || null);
  }, [orders, profile?.id]);

  // 3. Claim Order with claim_order RPC
  const claimOrder = async (orderId: string): Promise<{ success: boolean; message?: string }> => {
    if (activeDelivery) {
      return {
        success: false,
        message: 'You already have an active delivery in progress! Finish it before claiming another.',
      };
    }

    const partnerId = profile?.id || 'partner_ramesh';
    const partnerName = profile?.full_name || 'Ramesh Kumar (Partner)';
    const partnerVehicle = profile?.vehicle || 'Bike';

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('claim_order', {
          p_order_id: orderId,
        });

        if (error) {
          // If RPC fails because order was already taken
          await refreshOrders();
          return {
            success: false,
            message: error.message?.includes('already') || error.code === 'P0001'
              ? 'Oops! This order was just claimed by another delivery partner.'
              : error.message || 'Failed to claim order. Please refresh.',
          };
        }
      } catch (err: any) {
        console.warn('claim_order RPC call warning:', err?.message);
      }
    }

    // Local / optimistic state update
    const target = orders.find((o) => o.id === orderId);
    if (target) {
      const updated: Order = {
        ...target,
        delivery_partner_id: partnerId,
        delivery_partner: {
          full_name: partnerName,
          phone: profile?.phone || '+91 98765 99887',
          vehicle: partnerVehicle,
        },
      };
      setActiveDelivery(updated);
    }

    await refreshOrders();
    return { success: true };
  };

  // 4. Start / Stop Location Tracking with watchPositionAsync & KeepAwake
  const startLocationTracking = useCallback(async (orderId: string) => {
    try {
      await activateKeepAwakeAsync();

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Location permission not granted for delivery tracking');
        return;
      }

      // Stop existing watcher if any
      if (locationSubscriptionRef.current) {
        locationSubscriptionRef.current.remove();
        locationSubscriptionRef.current = null;
      }

      // Watch position every 5s / 10m
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        async (position) => {
          const { latitude: lat, longitude: lng, heading } = position.coords;
          const currentHeading = heading || 0;
          setCurrentLocation({ lat, lng, heading: currentHeading });

          // Stream location to Supabase delivery_locations table
          if (isSupabaseConfigured()) {
            try {
              await supabase.from('delivery_locations').upsert({
                order_id: orderId,
                partner_id: profile?.id || 'partner_ramesh',
                lat,
                lng,
                heading: currentHeading,
                updated_at: new Date().toISOString(),
              });
            } catch (err) {
              // ignore transient network glitches
            }
          }
        }
      );

      locationSubscriptionRef.current = sub;
    } catch (err) {
      console.warn('Failed to start location tracking:', err);
    }
  }, [profile?.id]);

  const stopLocationTracking = useCallback(async () => {
    try {
      if (locationSubscriptionRef.current) {
        locationSubscriptionRef.current.remove();
        locationSubscriptionRef.current = null;
      }
      await deactivateKeepAwake();
    } catch (err) {
      console.warn('Failed to stop location tracking:', err);
    }
  }, []);

  // Monitor active delivery to start/stop tracking
  useEffect(() => {
    if (activeDelivery && activeDelivery.status !== 'delivered' && activeDelivery.status !== 'cancelled') {
      startLocationTracking(activeDelivery.id);
    } else {
      stopLocationTracking();
    }

    return () => {
      stopLocationTracking();
    };
  }, [activeDelivery?.id, activeDelivery?.status, startLocationTracking, stopLocationTracking]);

  // 5. Update Delivery Status (picked_up -> delivered) via update_delivery_status RPC
  const updateStatus = async (
    orderId: string,
    status: 'picked_up' | 'delivered'
  ): Promise<{ success: boolean; message?: string }> => {
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.rpc('update_delivery_status', {
          p_order_id: orderId,
          p_status: status,
        });

        if (error) {
          console.warn('update_delivery_status RPC warning:', error.message);
        }
      } catch (err: any) {
        console.warn('RPC update_delivery_status error:', err?.message);
      }
    }

    if (status === 'delivered') {
      await stopLocationTracking();

      // Add to completed deliveries and earnings
      if (activeDelivery) {
        const finished: Order = { ...activeDelivery, status: 'delivered' };
        const updatedCompleted = [finished, ...completedDeliveries];
        setCompletedDeliveries(updatedCompleted);
        setActiveDelivery(null);
        try {
          await AsyncStorage.setItem(COMPLETED_DELIVERIES_KEY, JSON.stringify(updatedCompleted));
        } catch (e) {
          // ignore
        }
      }
    } else if (activeDelivery) {
      setActiveDelivery({ ...activeDelivery, status });
    }

    await refreshOrders();
    return { success: true };
  };

  // 6. Supabase Realtime Subscription for live order & location changes
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const channel = supabase
      .channel('delivery_fleet_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          refreshOrders();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'delivery_locations' },
        (payload: any) => {
          if (payload.new && activeDelivery && payload.new.order_id === activeDelivery.id) {
            setCurrentLocation({
              lat: payload.new.lat,
              lng: payload.new.lng,
              heading: payload.new.heading || 0,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeDelivery?.id, refreshOrders]);

  const totalEarnings = completedDeliveries.reduce(
    (sum, o) => sum + (o.delivery_fee || 25),
    0
  );

  return (
    <DeliveryContext.Provider
      value={{
        isOnline,
        setIsOnline,
        availableOrders,
        activeDelivery,
        completedDeliveries,
        totalEarnings,
        isLoading,
        claimOrder,
        updateStatus,
        refreshAvailableOrders: refreshOrders,
        currentLocation,
      }}
    >
      {children}
    </DeliveryContext.Provider>
  );
};

export const useDelivery = () => useContext(DeliveryContext);
