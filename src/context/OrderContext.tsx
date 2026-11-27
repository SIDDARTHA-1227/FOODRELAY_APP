import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Order, OrderItem, OrderStatus } from '../types';
import { supabase, isSupabaseConfigured } from '../api/supabase';
import { useAuth } from './AuthContext';

const ORDERS_STORAGE_KEY = '@foodrelay_orders_history_v1';

const INITIAL_DEMO_ORDERS: Order[] = [
  {
    id: 'ORD-729481',
    customer_id: 'cust_aarav',
    customer_name: 'Aarav Sharma',
    customer_phone: '+91 98765 43210',
    cook_id: 'cook_sunita',
    cook_name: 'Sunita Rao (Home Chef)',
    cook_latitude: 12.9784,
    cook_longitude: 77.6408,
    cook_address: '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru',
    delivery_partner_id: null,
    delivery_partner: null,
    status: 'ready',
    subtotal: 160,
    delivery_fee: 25,
    total: 193,
    delivery_address: 'Flat 402, Green View Apts, 12th Main, Indiranagar, Bengaluru - 560038',
    delivery_latitude: 12.9716,
    delivery_longitude: 77.6350,
    payment_method: 'Cash on Delivery',
    created_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    order_items: [
      { meal_id: 'm1', name: 'North Indian Ghar Ki Thali', price: 160, qty: 1 },
    ],
  },
];

interface PlaceOrderParams {
  cookId: string;
  cookName: string;
  items: { mealId: string; name: string; price: number; quantity: number }[];
  deliveryAddress: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
}

interface OrderContextType {
  orders: Order[];
  isLoading: boolean;
  placeOrder: (params: PlaceOrderParams) => Promise<{ success: boolean; orderId?: string; error?: string }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<{ success: boolean; error?: string }>;
  refreshOrders: () => Promise<void>;
}

const OrderContext = createContext<OrderContextType>({} as OrderContextType);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>(INITIAL_DEMO_ORDERS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      let localOrders: Order[] = INITIAL_DEMO_ORDERS;
      const stored = await AsyncStorage.getItem(ORDERS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localOrders = parsed;
        }
      }

      if (isSupabaseConfigured()) {
        const { data, error } = await supabase
          .from('orders')
          .select('*, order_items(*), cook:cook_id(full_name)')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const remoteOrders: Order[] = data.map((row: any) => ({
            id: row.id,
            customer_id: row.customer_id,
            customer_name: 'Aarav Sharma',
            customer_phone: '+91 98765 43210',
            cook_id: row.cook_id,
            cook_name: row.cook?.full_name || 'Verified Home Cook',
            cook_latitude: 12.9784,
            cook_longitude: 77.6408,
            cook_address: 'Indiranagar Kitchen, Bengaluru',
            delivery_partner_id: row.delivery_partner_id || null,
            delivery_partner: row.delivery_partner_id
              ? {
                  full_name: 'Ramesh Kumar (Partner)',
                  phone: '+91 98765 99887',
                  vehicle: 'Bike',
                }
              : null,
            status: row.status as OrderStatus,
            subtotal: Number(row.subtotal),
            delivery_fee: Number(row.delivery_fee) || 25,
            total: Number(row.total),
            delivery_address: row.delivery_address || 'Indiranagar, Bengaluru',
            delivery_latitude: 12.9716,
            delivery_longitude: 77.6350,
            payment_method: row.payment_method || 'Cash on Delivery',
            created_at: row.created_at,
            order_items: (row.order_items || []).map((oi: any) => ({
              id: oi.id,
              order_id: oi.order_id,
              meal_id: oi.meal_id,
              name: oi.name,
              price: Number(oi.price),
              qty: Number(oi.qty),
            })),
          }));

          const remoteIds = new Set(remoteOrders.map((o) => o.id));
          const uniqueLocals = localOrders.filter((o) => !remoteIds.has(o.id));
          const merged = [...remoteOrders, ...uniqueLocals];
          setOrders(merged);
          await AsyncStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(merged));
          return;
        }
      }

      setOrders(localOrders);
    } catch (err) {
      console.warn('Failed to load orders:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const placeOrder = async (
    params: PlaceOrderParams
  ): Promise<{ success: boolean; orderId?: string; error?: string }> => {
    const orderId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    const newOrderItems: OrderItem[] = params.items.map((it) => ({
      order_id: orderId,
      meal_id: it.mealId,
      name: it.name,
      price: it.price,
      qty: it.quantity,
    }));

    const newOrder: Order = {
      id: orderId,
      customer_id: profile?.id || 'guest_user_101',
      customer_name: profile?.full_name || 'Aarav Sharma',
      customer_phone: profile?.phone || '+91 98765 43210',
      cook_id: params.cookId,
      cook_name: params.cookName,
      cook_latitude: 12.9784,
      cook_longitude: 77.6408,
      cook_address: '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru',
      delivery_partner_id: null,
      delivery_partner: null,
      status: 'placed',
      subtotal: params.subtotal,
      delivery_fee: params.deliveryFee,
      total: params.total,
      delivery_address: params.deliveryAddress,
      delivery_latitude: 12.9716,
      delivery_longitude: 77.6350,
      payment_method: params.paymentMethod,
      created_at: new Date().toISOString(),
      order_items: newOrderItems,
    };

    const updated = [newOrder, ...orders];
    setOrders(updated);
    try {
      await AsyncStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      // ignore
    }

    if (!isSupabaseConfigured()) {
      return { success: true, orderId };
    }

    try {
      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .insert({
          id: orderId,
          customer_id: profile?.id || '00000000-0000-0000-0000-000000000000',
          cook_id: params.cookId.startsWith('cook_') ? null : params.cookId,
          status: 'placed',
          subtotal: params.subtotal,
          delivery_fee: params.deliveryFee,
          total: params.total,
          delivery_address: params.deliveryAddress,
          payment_method: params.paymentMethod,
        })
        .select();

      if (orderData && orderData[0]) {
        const oiPayload = params.items.map((it) => ({
          order_id: orderData[0].id,
          meal_id: it.mealId.startsWith('m') ? null : it.mealId,
          name: it.name,
          price: it.price,
          qty: it.quantity,
        }));
        await supabase.from('order_items').insert(oiPayload);
      }

      return { success: true, orderId };
    } catch (err: any) {
      return { success: true, orderId };
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ): Promise<{ success: boolean; error?: string }> => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    setOrders(updated);
    try {
      await AsyncStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      // ignore
    }

    if (!isSupabaseConfigured()) return { success: true };

    try {
      await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId);
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        isLoading,
        placeOrder,
        updateOrderStatus,
        refreshOrders: fetchOrders,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrders = () => useContext(OrderContext);
