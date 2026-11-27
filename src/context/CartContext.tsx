import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CartItem, MealItem } from '../types';
import { Alert } from 'react-native';

const CART_STORAGE_KEY = '@foodrelay_cart_v1';
export const DELIVERY_FEE = 25;
export const TAX_RATE = 0.05; // 5% GST on packaged food

interface AddToCartResult {
  success: boolean;
  conflict?: boolean;
  existingCookName?: string;
  newMeal?: MealItem;
}

interface CartContextType {
  items: CartItem[];
  cookId: string | null;
  cookName: string | null;
  itemTotal: number;
  deliveryFee: number;
  taxes: number;
  grandTotal: number;
  totalCount: number;
  addToCart: (meal: MealItem, forceReplace?: boolean) => AddToCartResult;
  removeFromCart: (mealId: string) => void;
  updateQuantity: (mealId: string, quantity: number) => void;
  clearCart: () => Promise<void>;
  getItemQuantity: (mealId: string) => number;
  pendingConflictMeal: MealItem | null;
  clearPendingConflict: () => void;
  confirmReplaceAndAdd: () => void;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cookId, setCookId] = useState<string | null>(null);
  const [cookName, setCookName] = useState<string | null>(null);
  const [pendingConflictMeal, setPendingConflictMeal] = useState<MealItem | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load persisted cart on mount
  useEffect(() => {
    const loadCart = async () => {
      try {
        const stored = await AsyncStorage.getItem(CART_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed.items) && parsed.items.length > 0) {
            setItems(parsed.items);
            setCookId(parsed.cookId || parsed.items[0]?.meal?.cook_id || null);
            setCookName(parsed.cookName || parsed.items[0]?.meal?.cook_name || null);
          }
        }
      } catch (err) {
        console.warn('Failed to load cart from AsyncStorage:', err);
      } finally {
        setIsLoaded(true);
      }
    };
    loadCart();
  }, []);

  // Save cart to AsyncStorage whenever state changes
  useEffect(() => {
    if (!isLoaded) return;
    const saveCart = async () => {
      try {
        if (items.length === 0) {
          await AsyncStorage.removeItem(CART_STORAGE_KEY);
        } else {
          await AsyncStorage.setItem(
            CART_STORAGE_KEY,
            JSON.stringify({ items, cookId, cookName })
          );
        }
      } catch (err) {
        console.warn('Failed to save cart to AsyncStorage:', err);
      }
    };
    saveCart();
  }, [items, cookId, cookName, isLoaded]);

  const getItemQuantity = (mealId: string): number => {
    const existing = items.find((i) => i.meal.id === mealId);
    return existing ? existing.quantity : 0;
  };

  const addToCart = (meal: MealItem, forceReplace: boolean = false): AddToCartResult => {
    // Check if cart has items from a different cook
    if (items.length > 0 && cookId && cookId !== meal.cook_id && !forceReplace) {
      setPendingConflictMeal(meal);
      return {
        success: false,
        conflict: true,
        existingCookName: cookName || 'another home chef',
        newMeal: meal,
      };
    }

    // If forcing replacement (or cart is empty)
    if (items.length === 0 || (cookId && cookId !== meal.cook_id && forceReplace)) {
      setItems([{ meal, quantity: 1 }]);
      setCookId(meal.cook_id);
      setCookName(meal.cook_name);
      setPendingConflictMeal(null);
      return { success: true };
    }

    // Otherwise add to existing cook's order
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.meal.id === meal.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        return updated;
      }
      return [...prev, { meal, quantity: 1 }];
    });
    setCookId(meal.cook_id);
    setCookName(meal.cook_name);
    return { success: true };
  };

  const confirmReplaceAndAdd = () => {
    if (pendingConflictMeal) {
      addToCart(pendingConflictMeal, true);
      setPendingConflictMeal(null);
    }
  };

  const clearPendingConflict = () => {
    setPendingConflictMeal(null);
  };

  const updateQuantity = (mealId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(mealId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.meal.id === mealId ? { ...i, quantity } : i))
    );
  };

  const removeFromCart = (mealId: string) => {
    setItems((prev) => {
      const updated = prev.filter((i) => i.meal.id !== mealId);
      if (updated.length === 0) {
        setCookId(null);
        setCookName(null);
      }
      return updated;
    });
  };

  const clearCart = async () => {
    setItems([]);
    setCookId(null);
    setCookName(null);
    setPendingConflictMeal(null);
    try {
      await AsyncStorage.removeItem(CART_STORAGE_KEY);
    } catch (e) {
      // ignore
    }
  };

  // Bill calculations
  const itemTotal = items.reduce((acc, curr) => acc + curr.meal.price * curr.quantity, 0);
  const deliveryFee = items.length > 0 ? DELIVERY_FEE : 0;
  const taxes = Math.round(itemTotal * TAX_RATE);
  const grandTotal = itemTotal > 0 ? itemTotal + deliveryFee + taxes : 0;
  const totalCount = items.reduce((acc, curr) => acc + curr.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        cookId,
        cookName,
        itemTotal,
        deliveryFee,
        taxes,
        grandTotal,
        totalCount,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getItemQuantity,
        pendingConflictMeal,
        clearPendingConflict,
        confirmReplaceAndAdd,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
