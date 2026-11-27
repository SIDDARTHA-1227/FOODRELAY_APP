import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { MealItem } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { formatDistance } from '../utils/distance';
import { tokens } from '../theme/colors';
import { borderRadius, shadows, spacing } from '../theme/spacing';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { triggerHaptic, useReduceMotion } from '../utils/animation';

interface MealCardProps {
  meal: MealItem;
  onPress: () => void;
}

export const MealCard: React.FC<MealCardProps> = ({ meal, onPress }) => {
  const { getItemQuantity, addToCart, updateQuantity } = useCart();
  const quantity = getItemQuantity(meal.id);
  const reduceMotion = useReduceMotion();

  const addScale = useSharedValue(1);

  const handleAdd = (e: any) => {
    e?.stopPropagation?.();
    triggerHaptic();
    if (!reduceMotion) {
      addScale.value = withTiming(0.92, { duration: 100 }, () => {
        addScale.value = withSpring(1);
      });
    }
    addToCart(meal);
  };

  const handleIncrement = (e: any) => {
    e?.stopPropagation?.();
    triggerHaptic();
    addToCart(meal);
  };

  const handleDecrement = (e: any) => {
    e?.stopPropagation?.();
    triggerHaptic();
    updateQuantity(meal.id, quantity - 1);
  };

  const addBtnAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: addScale.value }],
  }));

  return (
    <Card
      onPress={onPress}
      padding="none"
      style={styles.card}
      variant="default"
    >
      {/* Hero Image Container */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: meal.image_url }}
          style={styles.image}
          resizeMode="cover"
        />

        {/* Veg/Diet indicator badge on image */}
        <View style={styles.imageOverlayTop}>
          <Badge variant={meal.is_veg ? 'veg' : 'nonVeg'} />
          {meal.diet_tags && meal.diet_tags.length > 0 && (
            <Badge
              label={meal.diet_tags[0]}
              variant="mint"
              size="sm"
            />
          )}
        </View>

        {/* Calories & Prep Time Pills */}
        <View style={styles.imageOverlayBottom}>
          <View style={styles.statPill}>
            <Ionicons name="flame" size={13} color={tokens.saffron} />
            <Text style={styles.statText}>{meal.calories} kcal</Text>
          </View>
          <View style={styles.statPill}>
            <Ionicons name="time-outline" size={13} color={tokens.leafGreen} />
            <Text style={styles.statText}>{meal.prep_time_min} mins</Text>
          </View>
        </View>
      </View>

      {/* Meal Info Body */}
      <View style={styles.body}>
        {/* Cook verification row */}
        <View style={styles.cookRow}>
          <View style={styles.cookBadgeContainer}>
            <Ionicons name="shield-checkmark" size={14} color={tokens.leafGreen} />
            <Text style={styles.cookName} numberOfLines={1}>{meal.cook_name}</Text>
            <Badge label="Verified Cook" variant="mint" size="sm" />
          </View>
          <View style={styles.cookRightRow}>
            {meal.distance_km !== undefined && (
              <View style={styles.distanceBadge}>
                <Ionicons name="navigate" size={10} color={tokens.leafGreen} />
                <Text style={styles.distanceBadgeText}>{formatDistance(meal.distance_km)}</Text>
              </View>
            )}
            {meal.cook_rating && (
              <Badge
                label={String(meal.cook_rating)}
                variant="saffron"
                icon="star"
                size="sm"
              />
            )}
          </View>
        </View>

        {/* Meal Name & Description */}
        <Text style={styles.title} numberOfLines={1}>
          {meal.name}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {meal.description}
        </Text>

        {/* Diet Tags Row */}
        {meal.diet_tags && meal.diet_tags.length > 1 && (
          <View style={styles.tagsRow}>
            {meal.diet_tags.slice(1, 3).map((tag, idx) => (
              <View key={idx} style={styles.tagPill}>
                <Text style={styles.tagPillText}>#{tag}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Bottom Bar: Price & Stepper */}
        <View style={styles.footerRow}>
          <View>
            <Text style={styles.priceLabel}>Price</Text>
            <Text style={styles.priceValue}>₹{meal.price}</Text>
          </View>

          {/* Stepper / Add Button */}
          {quantity === 0 ? (
            <Animated.View style={addBtnAnimatedStyle}>
              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAdd}
                activeOpacity={0.8}
              >
                <Text style={styles.addButtonText}>ADD</Text>
                <Ionicons name="add" size={16} color={tokens.deepGreen} style={styles.addIcon} />
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleDecrement}
                activeOpacity={0.7}
              >
                <Ionicons name="remove" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.stepperCount}>{quantity}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={handleIncrement}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg, // 20px
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
    backgroundColor: '#F3EFE6',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlayTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  imageOverlayBottom: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    gap: 6,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    ...shadows.soft,
  },
  statText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    color: tokens.text,
  },
  body: {
    padding: spacing.md,
  },
  cookRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cookBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  cookName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.text,
    maxWidth: 130,
  },
  cookRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  distanceBadgeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 10,
    color: tokens.deepGreen,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 17,
    color: tokens.text,
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  description: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    lineHeight: 17,
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  tagPill: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  tagPillText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    color: tokens.muted,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: tokens.borderSubtle,
  },
  priceLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
  },
  priceValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: tokens.deepGreen,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.freshMint,
    borderWidth: 1.5,
    borderColor: tokens.leafGreen,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
    minHeight: 44,
    minWidth: 88,
    ...shadows.soft,
  },
  addButtonText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.deepGreen,
    fontSize: 13,
    marginRight: 2,
  },
  addIcon: {
    marginLeft: 2,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.leafGreen,
    borderRadius: borderRadius.md,
    paddingVertical: 2,
    paddingHorizontal: 4,
    gap: 4,
    minHeight: 44,
    ...shadows.greenGlow,
  },
  stepperBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperCount: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: '#FFFFFF',
    minWidth: 18,
    textAlign: 'center',
  },
});
