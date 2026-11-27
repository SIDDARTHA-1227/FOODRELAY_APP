export type UserRole = 'customer' | 'cook' | 'delivery' | 'delivery_partner';

export type VehicleType = 'Bike' | 'Scooter' | 'Cycle';

export interface UserProfile {
  id: string;
  phone: string;
  role: UserRole | null;
  full_name: string;
  avatar_url?: string;
  city: string;
  is_verified?: boolean; // For cooks: kitchen audit pass; For partners: onboarding audit pass
  bio?: string;
  speciality?: string;
  created_at?: string;
  address?: string;
  delivery_address?: string;
  latitude?: number;
  longitude?: number;
  lat?: number;
  lng?: number;
  area_name?: string;
  vehicle?: VehicleType;
  diet_preference?: string;
}

export interface CustomerSignupData {
  full_name: string;
  address: string;
  lat?: number;
  lng?: number;
  area_name?: string;
  city?: string;
  diet_preference?: string;
}

export interface CookSignupData {
  full_name: string;
  kitchen_name: string;
  kitchen_address: string;
  lat?: number;
  lng?: number;
  fssai_number: string;
  speciality: string;
  kitchen_photo_uri: string;
}

export interface DeliverySignupData {
  full_name: string;
  dob: Date;
  vehicle_type: VehicleType;
  vehicle_number?: string;
  licence_number?: string;
  licence_expiry?: Date;
  licence_photo_uri?: string;
  emergency_contact: string;
  consent_given: boolean;
}

export type DietCategory = 'All' | 'High Protein' | 'Low Oil' | 'Diabetic Friendly' | 'Vegan' | 'Millet';

export interface MealItem {
  id: string;
  name: string;
  description: string;
  price: number;
  cook_id: string;
  cook_name: string;
  cook_verified?: boolean;
  cook_rating?: number;
  cook_location?: string;
  cook_story?: string;
  cook_latitude?: number;
  cook_longitude?: number;
  distance_km?: number;
  calories: number;
  prep_time_min: number;
  image_url: string;
  is_veg: boolean;
  diet_tags: string[];
  ingredients: string[];
  is_available: boolean;
  created_at?: string;
}

export interface CartItem {
  meal: MealItem;
  quantity: number;
}

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id?: string;
  order_id?: string;
  meal_id: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  cook_id: string;
  cook_name?: string;
  cook_latitude?: number;
  cook_longitude?: number;
  cook_address?: string;
  delivery_partner_id?: string | null;
  delivery_partner?: {
    full_name: string;
    phone: string;
    vehicle?: VehicleType;
  } | null;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  payment_method: string;
  created_at: string;
  order_items?: OrderItem[];
}

export interface DeliveryLocation {
  order_id: string;
  partner_id: string;
  lat: number;
  lng: number;
  heading?: number;
  updated_at?: string;
}
