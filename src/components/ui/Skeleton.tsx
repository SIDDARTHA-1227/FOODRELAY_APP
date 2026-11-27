import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { tokens } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { useReduceMotion } from '../../utils/animation';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius: radius = borderRadius.sm,
  style,
}) => {
  const shimmer = useSharedValue(0);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (!reduceMotion) {
      shimmer.value = withRepeat(
        withTiming(1, {
          duration: 900,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
        }),
        -1,
        true
      );
    }
  }, [reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { opacity: 0.6 };
    }
    const opacity = interpolate(shimmer.value, [0, 1], [0.35, 0.75]);
    return {
      opacity,
    };
  });

  return (
    <Animated.View
      style={[
        styles.base,
        {
          width: width as any,
          height,
          borderRadius: radius,
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

export const SkeletonCard: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  return (
    <View style={[styles.cardContainer, style]}>
      <Skeleton height={140} borderRadius={borderRadius.md} />
      <View style={{ marginTop: spacing.sm }}>
        <Skeleton width="65%" height={16} />
        <Skeleton width="40%" height={12} style={{ marginTop: 6 }} />
        <View style={styles.cardFooter}>
          <Skeleton width="30%" height={14} />
          <Skeleton width="25%" height={28} borderRadius={borderRadius.sm} />
        </View>
      </View>
    </View>
  );
};

export const SkeletonAvatar: React.FC<{ size?: number; style?: ViewStyle }> = ({
  size = 48,
  style,
}) => {
  return (
    <Skeleton
      width={size}
      height={size}
      borderRadius={size / 2}
      style={style}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: '#E5E7EB',
  },
  cardContainer: {
    backgroundColor: tokens.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: tokens.borderSubtle,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
});
