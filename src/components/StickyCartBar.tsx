import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useCart } from '../context/CartContext';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../theme/colors';
import { borderRadius, shadows, spacing } from '../theme/spacing';
import { triggerHaptic, useReduceMotion } from '../utils/animation';

interface StickyCartBarProps {
  onPress: () => void;
}

export const StickyCartBar: React.FC<StickyCartBarProps> = ({ onPress }) => {
  const { totalCount, grandTotal, cookName } = useCart();
  const reduceMotion = useReduceMotion();

  const translateY = useSharedValue(60);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (totalCount > 0) {
      translateY.value = reduceMotion ? 0 : withSpring(0, { damping: 15, stiffness: 200 });
    } else {
      translateY.value = 80;
    }
  }, [totalCount, reduceMotion]);

  const handlePressIn = () => {
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.97, { duration: 100 });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 14, stiffness: 300 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  if (totalCount === 0) return null;

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ width: '100%' }}
      >
        <LinearGradient
          colors={[tokens.deepGreen, tokens.leafGreen]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.container}
        >
          <View style={styles.left}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalCount}</Text>
            </View>
            <View>
              <Text style={styles.titleText}>
                {totalCount} {totalCount === 1 ? 'item' : 'items'} • ₹{grandTotal}
              </Text>
              {cookName && (
                <Text style={styles.subtitleText} numberOfLines={1}>
                  Fresh from {cookName}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.right}>
            <Text style={styles.ctaText}>View Cart</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 18,
    left: spacing.md,
    right: spacing.md,
    zIndex: 999,
    ...shadows.floating,
  },
  container: {
    borderRadius: borderRadius.md, // 16px
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  badge: {
    backgroundColor: '#FFFFFF',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.soft,
  },
  badgeText: {
    color: tokens.deepGreen,
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
  },
  titleText: {
    color: '#FFFFFF',
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  subtitleText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: borderRadius.sm,
  },
  ctaText: {
    color: '#FFFFFF',
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
  },
});
