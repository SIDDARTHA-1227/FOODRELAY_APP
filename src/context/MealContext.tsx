import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { MealItem } from '../types';
import { supabase, isSupabaseConfigured } from '../api/supabase';
import { INITIAL_MEALS } from '../data/mockMeals';
import { useLocation } from './LocationContext';
import { calculateHaversineDistanceKm } from '../utils/distance';
import { NearbyCookSummary } from '../components/NearbyCooksCarousel';

interface MealContextType {
  meals: MealItem[];
  nearbyCooks: NearbyCookSummary[];
  isLoading: boolean;
  refreshMeals: () => Promise<void>;
  addMeal: (meal: Omit<MealItem, 'id' | 'created_at'>) => Promise<{ success: boolean; error?: string }>;
  updateMeal: (id: string, updates: Partial<MealItem>) => Promise<{ success: boolean; error?: string }>;
}

const MealContext = createContext<MealContextType>({} as MealContextType);

export const MealProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { latitude, longitude } = useLocation();
  const [rawMeals, setRawMeals] = useState<MealItem[]>(INITIAL_MEALS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchMeals = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { data, error } = await supabase
          .from('meals')
          .select('*, cook:cook_id(full_name, is_verified, bio)')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: MealItem[] = data.map((row: any) => ({
            id: row.id,
            name: row.name,
            description: row.description || '',
            price: Number(row.price),
            cook_id: row.cook_id,
            cook_name: row.cook?.full_name || 'Verified Home Chef',
            cook_verified: row.cook?.is_verified ?? true,
            cook_story: row.cook?.bio || row.description || 'Passionate about authentic home recipes.',
            cook_rating: 4.9,
            cook_location: 'Neighborhood Kitchen',
            cook_latitude: 12.9784, // Default Indiranagar if unspecified
            cook_longitude: 77.6408,
            calories: Number(row.calories) || 420,
            prep_time_min: Number(row.prep_time_min) || 30,
            image_url: row.image_url || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
            is_veg: Boolean(row.is_veg),
            diet_tags: Array.isArray(row.diet_tags) ? row.diet_tags : (row.diet_tags ? [row.diet_tags] : ['High Protein']),
            ingredients: Array.isArray(row.ingredients)
              ? row.ingredients
              : ['Cold-pressed oil', 'Fresh farm vegetables', 'Hand-ground spices'],
            is_available: row.is_available ?? true,
            created_at: row.created_at,
          }));

          const supabaseIds = new Set(mapped.map((m) => m.id));
          const remainingInitial = INITIAL_MEALS.filter((m) => !supabaseIds.has(m.id));
          setRawMeals([...mapped, ...remainingInitial]);
          return;
        }
      }
      setRawMeals(INITIAL_MEALS);
    } catch (err) {
      console.warn('Failed to fetch meals from Supabase:', err);
      setRawMeals(INITIAL_MEALS);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  // Compute live Haversine distances based on customer latitude & longitude
  const meals = useMemo(() => {
    return rawMeals
      .map((meal) => {
        let distance_km: number | undefined = undefined;
        if (meal.cook_latitude && meal.cook_longitude && latitude && longitude) {
          distance_km = calculateHaversineDistanceKm(
            latitude,
            longitude,
            meal.cook_latitude,
            meal.cook_longitude
          );
        }
        return {
          ...meal,
          distance_km,
        };
      })
      .sort((a, b) => {
        if (a.distance_km === undefined) return 1;
        if (b.distance_km === undefined) return -1;
        return a.distance_km - b.distance_km;
      });
  }, [rawMeals, latitude, longitude]);

  // Extract unique nearby cooks sorted by Haversine distance
  const nearbyCooks = useMemo(() => {
    const cookMap = new Map<string, NearbyCookSummary>();

    meals.forEach((m) => {
      const existing = cookMap.get(m.cook_id);
      if (existing) {
        existing.meal_count += 1;
      } else {
        cookMap.set(m.cook_id, {
          cook_id: m.cook_id,
          cook_name: m.cook_name,
          cook_location: m.cook_location,
          cook_rating: m.cook_rating,
          cook_verified: m.cook_verified,
          distance_km: m.distance_km,
          meal_count: 1,
        });
      }
    });

    return Array.from(cookMap.values()).sort((a, b) => {
      if (a.distance_km === undefined) return 1;
      if (b.distance_km === undefined) return -1;
      return a.distance_km - b.distance_km;
    });
  }, [meals]);

  const addMeal = async (
    mealData: Omit<MealItem, 'id' | 'created_at'>
  ): Promise<{ success: boolean; error?: string }> => {
    const tempId = 'meal_' + Date.now();
    const newMeal: MealItem = {
      ...mealData,
      id: tempId,
      created_at: new Date().toISOString(),
    };

    setRawMeals((prev) => [newMeal, ...prev]);

    if (!isSupabaseConfigured()) {
      return { success: true };
    }

    try {
      const { data, error } = await supabase.from('meals').insert({
        name: mealData.name,
        description: mealData.description,
        price: mealData.price,
        cook_id: mealData.cook_id,
        calories: mealData.calories,
        prep_time_min: mealData.prep_time_min,
        image_url: mealData.image_url,
        is_veg: mealData.is_veg,
        diet_tags: mealData.diet_tags,
        is_available: mealData.is_available,
      }).select();

      if (data && data[0]) {
        setRawMeals((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: data[0].id } : m))
        );
      }
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  const updateMeal = async (
    id: string,
    updates: Partial<MealItem>
  ): Promise<{ success: boolean; error?: string }> => {
    setRawMeals((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
    );

    if (!isSupabaseConfigured()) return { success: true };

    try {
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.price !== undefined) dbUpdates.price = updates.price;
      if (updates.calories !== undefined) dbUpdates.calories = updates.calories;
      if (updates.prep_time_min !== undefined) dbUpdates.prep_time_min = updates.prep_time_min;
      if (updates.image_url !== undefined) dbUpdates.image_url = updates.image_url;
      if (updates.is_veg !== undefined) dbUpdates.is_veg = updates.is_veg;
      if (updates.diet_tags !== undefined) dbUpdates.diet_tags = updates.diet_tags;
      if (updates.is_available !== undefined) dbUpdates.is_available = updates.is_available;

      await supabase.from('meals').update(dbUpdates).eq('id', id);
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  return (
    <MealContext.Provider
      value={{
        meals,
        nearbyCooks,
        isLoading,
        refreshMeals: fetchMeals,
        addMeal,
        updateMeal,
      }}
    >
      {children}
    </MealContext.Provider>
  );
};

export const useMeals = () => useContext(MealContext);
