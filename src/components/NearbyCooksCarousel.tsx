import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { formatDistance } from '../utils/distance';
import { tokens } from '../theme/colors';
import { borderRadius, shadows, spacing } from '../theme/spacing';
import { SectionHeader } from './ui/SectionHeader';
import { Badge } from './ui/Badge';
import { triggerHaptic, useReduceMotion } from '../utils/animation';

export interface NearbyCookSummary {
  cook_id: string;
  cook_name: string;
  cook_location?: string;
  cook_rating?: number;
  cook_verified?: boolean;
  distance_km?: number;
  speciality?: string;
  meal_count: number;
}

interface NearbyCooksCarouselProps {
  cooks: NearbyCookSummary[];
  selectedCookId: string | null;
  onSelectCook: (cookId: string | null) => void;
}

const CookCardItem: React.FC<{
  cook: NearbyCookSummary;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ cook, isSelected, onSelect }) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();
  const distLabel = cook.distance_km !== undefined ? formatDistance(cook.distance_km) : 'Nearby';

  const handlePressIn = () => {
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.95, { duration: 100 });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 14, stiffness: 300 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        style={[styles.card, isSelected && styles.cardSelected]}
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {/* Avatar with Verified Badge */}
        <View style={styles.avatarWrapper}>
          <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
            <Text style={[styles.avatarText, isSelected && styles.avatarTextSelected]}>
              {cook.cook_name.charAt(0)}
            </Text>
          </View>
          {cook.cook_verified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-sharp" size={10} color="#FFFFFF" />
            </View>
          )}
        </View>

        {/* Cook Info */}
        <Text style={styles.cookName} numberOfLines={1}>
          {cook.cook_name}
        </Text>

        {/* Distance Pill */}
        <View style={[styles.distancePill, isSelected && styles.distancePillSelected]}>
          <Ionicons
            name="navigate"
            size={10}
            color={isSelected ? '#FFFFFF' : tokens.leafGreen}
          />
          <Text
            style={[styles.distanceText, isSelected && styles.distanceTextSelected]}
          >
            {distLabel}
          </Text>
        </View>

        {/* Rating */}
        {cook.cook_rating && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={11} color={tokens.saffron} />
            <Text style={styles.ratingText}>{cook.cook_rating}</Text>
            <Text style={styles.mealCountText}>• {cook.meal_count} meals</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

export const NearbyCooksCarousel: React.FC<NearbyCooksCarouselProps> = ({
  cooks,
  selectedCookId,
  onSelectCook,
}) => {
  if (cooks.length === 0) return null;

  return (
    <View style={styles.container}>
      <SectionHeader
        title="Nearby Home Kitchens"
        subtitle="Cooked fresh in neighborhood homes"
        actionText={selectedCookId ? 'Show All' : undefined}
        onActionPress={selectedCookId ? () => onSelectCook(null) : undefined}
        accent="green"
        style={{ marginHorizontal: spacing.md }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {cooks.map((cook) => (
          <CookCardItem
            key={cook.cook_id}
            cook={cook}
            isSelected={selectedCookId === cook.cook_id}
            onSelect={() => onSelectCook(selectedCookId === cook.cook_id ? null : cook.cook_id)}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  card: {
    width: 130,
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.md, // 16px
    padding: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: tokens.borderSubtle,
    ...shadows.soft,
  },
  cardSelected: {
    borderColor: tokens.leafGreen,
    backgroundColor: '#F0FDF4',
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 8,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSelected: {
    backgroundColor: tokens.leafGreen,
  },
  avatarText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
  },
  avatarTextSelected: {
    color: '#FFFFFF',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    backgroundColor: tokens.leafGreen,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cookName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: tokens.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    marginBottom: 6,
  },
  distancePillSelected: {
    backgroundColor: tokens.leafGreen,
  },
  distanceText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 10,
    color: tokens.deepGreen,
  },
  distanceTextSelected: {
    color: '#FFFFFF',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 11,
    color: tokens.text,
  },
  mealCountText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 10,
    color: tokens.muted,
  },
});
