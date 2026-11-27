import React, { useState } from 'react';
import {
  Text,
  TextInput,
  StyleSheet,
  View,
  ViewStyle,
  TextInputProps,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  interpolateColor,
} from 'react-native-reanimated';
import { tokens } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { useReduceMotion } from '../../utils/animation';

interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  value = '',
  onChangeText,
  error,
  leftAccessory,
  rightAccessory,
  containerStyle,
  onFocus,
  onBlur,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const isFilled = value.length > 0;
  const reduceMotion = useReduceMotion();

  // Animation values: 0 = unfocused/empty, 1 = focused or filled
  const focusAnim = useSharedValue(isFilled ? 1 : 0);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    if (!reduceMotion) {
      focusAnim.value = withTiming(1, { duration: 200 }); // Under 400ms
    } else {
      focusAnim.value = 1;
    }
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    if (!value && !reduceMotion) {
      focusAnim.value = withTiming(0, { duration: 200 });
    } else if (!value) {
      focusAnim.value = 0;
    }
    onBlur?.(e);
  };

  // Re-sync if value changes programmatically
  React.useEffect(() => {
    if (value.length > 0 && focusAnim.value !== 1) {
      focusAnim.value = withTiming(1, { duration: 150 });
    } else if (value.length === 0 && !isFocused && focusAnim.value !== 0) {
      focusAnim.value = withTiming(0, { duration: 150 });
    }
  }, [value, isFocused]);

  const animatedLabelStyle = useAnimatedStyle(() => {
    const translateY = interpolate(focusAnim.value, [0, 1], [0, -22]);
    const fontSize = interpolate(focusAnim.value, [0, 1], [15, 11]);
    const color = interpolateColor(
      focusAnim.value,
      [0, 1],
      [tokens.muted, error ? tokens.error : tokens.leafGreen]
    );

    return {
      transform: [{ translateY }],
      fontSize,
      color,
    };
  });

  const animatedContainerStyle = useAnimatedStyle(() => {
    const borderColor = interpolateColor(
      focusAnim.value,
      [0, 1],
      [tokens.border, error ? tokens.error : tokens.leafGreen]
    );

    return {
      borderColor,
    };
  });

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Animated.View
        style={[
          styles.container,
          animatedContainerStyle,
          isFocused && styles.focusedGlow,
          error ? styles.errorBorder : null,
        ]}
      >
        {leftAccessory && (
          <View style={styles.leftAccessory}>
            {typeof leftAccessory === 'string' || typeof leftAccessory === 'number' ? (
              <Text style={styles.accessoryText}>{leftAccessory}</Text>
            ) : (
              leftAccessory
            )}
          </View>
        )}

        <View style={styles.inputInner}>
          <Animated.Text
            style={[
              styles.floatingLabel,
              animatedLabelStyle,
            ]}
            pointerEvents="none"
          >
            {label}
          </Animated.Text>

          <TextInput
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            style={styles.textInput}
            placeholderTextColor="transparent"
            {...props}
          />
        </View>

        {rightAccessory && (
          <View style={styles.rightAccessory}>
            {typeof rightAccessory === 'string' || typeof rightAccessory === 'number' ? (
              <Text style={styles.accessoryText}>{rightAccessory}</Text>
            ) : (
              rightAccessory
            )}
          </View>
        )}
      </Animated.View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.surface,
    borderWidth: 1.5,
    borderRadius: borderRadius.md, // 16px
    paddingHorizontal: spacing.md,
    height: 56,
  },
  focusedGlow: {
    shadowColor: tokens.leafGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  errorBorder: {
    borderColor: tokens.error,
  },
  inputInner: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  floatingLabel: {
    position: 'absolute',
    left: 0,
    fontFamily: 'Poppins-Medium',
  },
  textInput: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 15,
    color: tokens.text,
    paddingVertical: 0,
    marginTop: 8,
  },
  leftAccessory: {
    marginRight: spacing.sm,
  },
  rightAccessory: {
    marginLeft: spacing.sm,
  },
  accessoryText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: tokens.text,
  },
  errorText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.error,
    marginTop: 4,
    marginLeft: spacing.xs,
  },
});
