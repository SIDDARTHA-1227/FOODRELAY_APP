import React from 'react';
import {
  Text,
  StyleSheet,
  ViewStyle,
  Pressable,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined' | 'mint' | 'saffron';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  style,
  variant = 'default',
  padding = 'md',
}) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();

  const handlePressIn = () => {
    if (!onPress) return;
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.98, { duration: 120 });
    }
  };

  const handlePressOut = () => {
    if (!onPress) return;
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const paddingStyle = {
    none: 0,
    sm: spacing.sm,
    md: spacing.md,
    lg: spacing.lg,
  }[padding];

  const cardContent = (
    <View
      style={[
        styles.base,
        {
          padding: paddingStyle,
          borderRadius: borderRadius.lg, // 20px
        },
        variant === 'default' && styles.default,
        variant === 'elevated' && styles.elevated,
        variant === 'outlined' && styles.outlined,
        variant === 'mint' && styles.mint,
        variant === 'saffron' && styles.saffron,
        style,
      ]}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={styles.defaultText}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );

  if (onPress) {
    return (
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{ width: '100%' }}
        >
          {cardContent}
        </Pressable>
      </Animated.View>
    );
  }

  return cardContent;
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: tokens.surface,
    borderWidth: 1,
    borderColor: tokens.borderSubtle,
    overflow: 'hidden',
  },
  defaultText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: tokens.text,
  },
  default: {
    ...shadows.soft,
  },
  elevated: {
    ...shadows.card,
    borderColor: 'transparent',
  },
  outlined: {
    borderColor: tokens.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  mint: {
    backgroundColor: '#F0FDF4',
    borderColor: '#DCFCE7',
    ...shadows.soft,
  },
  saffron: {
    backgroundColor: '#FFFBF2',
    borderColor: '#FED7AA',
    ...shadows.soft,
  },
});
