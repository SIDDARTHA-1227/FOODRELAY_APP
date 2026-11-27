import React from 'react';
import {
  Text,
  StyleSheet,
  Pressable,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: string;
  emoji?: string;
  style?: ViewStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  icon,
  emoji,
  style,
}) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();

  const handlePressIn = () => {
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.94, { duration: 100 });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 15, stiffness: 350 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.base,
          selected ? styles.selected : styles.unselected,
        ]}
      >
        {emoji ? (
          <Text style={styles.emojiText}>{emoji}</Text>
        ) : icon ? (
          <Ionicons
            name={icon as any}
            size={14}
            color={selected ? tokens.deepGreen : tokens.muted}
            style={styles.icon}
          />
        ) : selected ? (
          <Ionicons
            name="checkmark-circle"
            size={14}
            color={tokens.leafGreen}
            style={styles.icon}
          />
        ) : null}

        <Text
          style={[
            styles.label,
            selected ? styles.labelSelected : styles.labelUnselected,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
  },
  unselected: {
    backgroundColor: tokens.surface,
    borderColor: tokens.border,
  },
  selected: {
    backgroundColor: tokens.freshMint,
    borderColor: tokens.leafGreen,
  },
  label: {
    fontSize: 13,
  },
  labelUnselected: {
    fontFamily: 'Poppins-Medium',
    color: tokens.text,
  },
  labelSelected: {
    fontFamily: 'Poppins-Bold',
    color: tokens.deepGreen,
  },
  icon: {
    marginRight: 6,
  },
  emojiText: {
    fontSize: 14,
    marginRight: 6,
  },
});
