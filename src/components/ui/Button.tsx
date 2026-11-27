import React from 'react';
import {
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Pressable,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

export interface ButtonProps {
  title?: string;
  children?: React.ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'saffron';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode | keyof typeof Ionicons.glyphMap | string;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle | ViewStyle[];
  textStyle?: TextStyle | TextStyle[];
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = false,
}) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();

  const handlePressIn = () => {
    if (disabled || loading) return;
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.96, { duration: 120 });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isGradient = variant === 'primary' || variant === 'saffron';
  const gradientColors: [string, string] =
    variant === 'saffron'
      ? [tokens.saffron, tokens.saffronDark]
      : [tokens.deepGreen, tokens.leafGreen];

  const sizeStyles = {
    sm: { paddingVertical: 10, paddingHorizontal: 16, fontSize: 13, iconSize: 14 },
    md: { paddingVertical: 14, paddingHorizontal: 20, fontSize: 15, iconSize: 18 },
    lg: { paddingVertical: 18, paddingHorizontal: 24, fontSize: 16, iconSize: 20 },
  }[size];

  const iconColor =
    variant === 'primary' || variant === 'saffron'
      ? tokens.textInverse
      : variant === 'ghost'
      ? tokens.leafGreen
      : tokens.deepGreen;

  const renderIconContent = () => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      if (Ionicons && Ionicons.glyphMap && icon in Ionicons.glyphMap) {
        return (
          <Ionicons
            name={icon as any}
            size={sizeStyles.iconSize}
            color={iconColor}
          />
        );
      }
      return (
        <Text style={[styles.iconText, { fontSize: sizeStyles.iconSize, color: iconColor }]}>
          {icon}
        </Text>
      );
    }
    if (typeof icon === 'number') {
      return (
        <Text style={[styles.iconText, { fontSize: sizeStyles.iconSize, color: iconColor }]}>
          {icon}
        </Text>
      );
    }
    return icon;
  };

  const renderLabel = () => {
    const defaultTextStyle =
      variant === 'primary' || variant === 'saffron'
        ? styles.primaryText
        : variant === 'secondary'
        ? styles.secondaryText
        : styles.ghostText;

    if (title !== undefined && title !== null) {
      return (
        <Text
          style={[
            defaultTextStyle,
            { fontSize: sizeStyles.fontSize },
            textStyle,
          ]}
        >
          {title}
        </Text>
      );
    }

    if (typeof children === 'string' || typeof children === 'number') {
      return (
        <Text
          style={[
            defaultTextStyle,
            { fontSize: sizeStyles.fontSize },
            textStyle,
          ]}
        >
          {children}
        </Text>
      );
    }

    if (children) {
      return <>{children}</>;
    }

    return null;
  };

  return (
    <Animated.View
      style={[
        animatedStyle,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.base,
          { borderRadius: borderRadius.md },
          variant === 'secondary' && styles.secondary,
          variant === 'ghost' && styles.ghost,
          (disabled || loading) && styles.disabled,
          fullWidth && styles.fullWidth,
        ]}
      >
        {isGradient ? (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.gradientWrapper,
              {
                paddingVertical: sizeStyles.paddingVertical,
                paddingHorizontal: sizeStyles.paddingHorizontal,
                borderRadius: borderRadius.md,
              },
              variant === 'primary' && shadows.greenGlow,
              variant === 'saffron' && shadows.saffronGlow,
            ]}
          >
            {loading ? (
              <ActivityIndicator color={tokens.textInverse} size="small" />
            ) : (
              <View style={styles.contentRow}>
                {icon && iconPosition === 'left' && (
                  <View style={styles.iconLeft}>{renderIconContent()}</View>
                )}
                {renderLabel()}
                {icon && iconPosition === 'right' && (
                  <View style={styles.iconRight}>{renderIconContent()}</View>
                )}
              </View>
            )}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.contentRow,
              {
                paddingVertical: sizeStyles.paddingVertical,
                paddingHorizontal: sizeStyles.paddingHorizontal,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator
                color={variant === 'ghost' ? tokens.leafGreen : tokens.deepGreen}
                size="small"
              />
            ) : (
              <>
                {icon && iconPosition === 'left' && (
                  <View style={styles.iconLeft}>{renderIconContent()}</View>
                )}
                {renderLabel()}
                {icon && iconPosition === 'right' && (
                  <View style={styles.iconRight}>{renderIconContent()}</View>
                )}
              </>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  gradientWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconRight: {
    marginLeft: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontFamily: 'Poppins-Medium',
  },
  primaryText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.textInverse,
    textAlign: 'center',
  },
  secondary: {
    backgroundColor: tokens.freshMint,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  secondaryText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.deepGreen,
    textAlign: 'center',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostText: {
    fontFamily: 'Poppins-SemiBold',
    color: tokens.leafGreen,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
});
