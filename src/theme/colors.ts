/**
 * FoodRelay Design System Color Tokens
 * Healthy home-cooked marketplace: fresh, warm, premium, friendly.
 */

export const tokens = {
  // Brand Palette
  leafGreen: '#16A34A',   // Primary brand green
  deepGreen: '#0F5132',   // Premium forest depth for gradients & headers
  freshMint: '#DCFCE7',   // Soft mint pill background & highlights
  mint: '#DCFCE7',        // Convenient alias
  saffron: '#FF8A00',     // Highlights, offers, ratings, Indian culinary accent
  saffronLight: '#FFF7ED',
  saffronDark: '#EA580C',
  
  // Surfaces & Backgrounds
  warmCream: '#FFFBF2',   // Warm cream app background
  background: '#FFFBF2',  // Convenient alias
  surface: '#FFFFFF',     // Clean white card & surface
  surfaceElevated: '#FFFFFF',
  surfaceSubtle: '#FBF8F1',
  
  // Text Colors
  text: '#1F2937',        // Rich charcoal primary text
  textSecondary: '#4B5563',
  muted: '#6B7280',       // Accessible secondary / placeholder
  textInverse: '#FFFFFF',
  
  // Borders & Dividers
  border: '#EAE5D9',      // Warm organic border
  borderSubtle: '#F4EFE6',
  borderLight: '#F3F4F6',
  
  // Status Colors
  success: '#16A34A',
  warning: '#F59E0B',
  error: '#DC2626',
  info: '#0284C7',
  
  // Order Status Accents
  statusPlaced: '#FF8A00',
  statusAccepted: '#0284C7',
  statusPreparing: '#F59E0B',
  statusReady: '#16A34A',
  statusDelivered: '#4B5563',
};

// Backwards-compatible nested theme structure for existing screens
export const colors = {
  // Direct tokens
  leafGreen: tokens.leafGreen,
  deepGreen: tokens.deepGreen,
  freshMint: tokens.freshMint,
  saffron: tokens.saffron,
  warmCream: tokens.warmCream,
  surface: tokens.surface,
  textPrimary: tokens.text,
  muted: tokens.muted,
  errorColor: tokens.error,

  // Semantic nested groups (backwards compatibility)
  cream: {
    background: tokens.warmCream,
    card: tokens.surface,
    surface: tokens.surfaceSubtle,
    border: tokens.border,
    cardElevated: tokens.surfaceElevated,
    light: tokens.warmCream,
  },
  green: {
    primary: tokens.leafGreen,
    primaryDark: tokens.deepGreen,
    secondary: tokens.deepGreen,
    light: tokens.freshMint,
    accent: tokens.leafGreen,
    emerald: tokens.leafGreen,
    badge: tokens.freshMint,
    badgeText: tokens.deepGreen,
  },
  terracotta: {
    primary: tokens.saffron,
    light: tokens.saffronLight,
    dark: tokens.saffronDark,
  },
  text: {
    primary: tokens.text,
    secondary: tokens.textSecondary,
    muted: tokens.muted,
    inverse: tokens.textInverse,
    accent: tokens.deepGreen,
  },
  status: {
    success: tokens.success,
    warning: tokens.warning,
    error: tokens.error,
    info: tokens.info,
    placed: tokens.statusPlaced,
    accepted: tokens.statusAccepted,
    preparing: tokens.statusPreparing,
    ready: tokens.statusReady,
    delivered: tokens.statusDelivered,
  },
};

export { typography, fontFamilies } from './typography';
