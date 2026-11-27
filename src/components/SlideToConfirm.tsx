import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../theme/colors';
import { fontFamilies } from '../theme/typography';
import { borderRadius } from '../theme/spacing';
import { triggerHaptic, useReduceMotion } from '../utils/animation';

interface SlideToConfirmProps {
  label: string;
  confirmedLabel?: string;
  icon?: keyof typeof Ionicons.glyphMap | string | React.ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  color?: string;
  trackColor?: string;
}

const BUTTON_HEIGHT = 56;
const THUMB_SIZE = 48;
const PADDING = 4;

export const SlideToConfirm: React.FC<SlideToConfirmProps> = ({
  label,
  confirmedLabel = 'Confirmed',
  icon = 'arrow-forward',
  onConfirm,
  disabled = false,
  color = tokens.leafGreen,
  trackColor = tokens.freshMint,
}) => {
  const reduceMotion = useReduceMotion();
  const [containerWidth, setContainerWidth] = React.useState(
    Dimensions.get('window').width - 40
  );
  const maxTranslate = Math.max(0, containerWidth - THUMB_SIZE - PADDING * 2);

  const translateX = useSharedValue(0);
  const isCompleted = useSharedValue(false);

  const handleComplete = () => {
    triggerHaptic();
    onConfirm();
    // Reset slider after a brief moment
    setTimeout(() => {
      translateX.value = withTiming(0, { duration: 250 });
      isCompleted.value = false;
    }, 1500);
  };

  const panGesture = Gesture.Pan()
    .enabled(!disabled)
    .onUpdate((event) => {
      if (isCompleted.value) return;
      const x = Math.max(0, Math.min(event.translationX, maxTranslate));
      translateX.value = x;
    })
    .onEnd(() => {
      if (isCompleted.value) return;
      if (translateX.value > maxTranslate * 0.75) {
        translateX.value = withSpring(maxTranslate, { damping: 20 });
        isCompleted.value = true;
        runOnJS(handleComplete)();
      } else {
        translateX.value = withSpring(0, { damping: 20 });
      }
    });

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const textAnimatedStyle = useAnimatedStyle(() => {
    const opacity = 1 - translateX.value / (maxTranslate * 0.6);
    return {
      opacity: Math.max(0, opacity),
    };
  });

  const renderThumbIcon = () => {
    if (typeof icon === 'string') {
      return <Ionicons name={(icon as any) || 'arrow-forward'} size={22} color="#FFFFFF" />;
    }
    if (typeof icon === 'number') {
      return <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>{icon}</Text>;
    }
    return icon || <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />;
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: trackColor, opacity: disabled ? 0.6 : 1 },
      ]}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <Animated.Text style={[styles.label, textAnimatedStyle]}>
        {label}
      </Animated.Text>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: color },
            thumbAnimatedStyle,
          ]}
        >
          {renderThumbIcon()}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: BUTTON_HEIGHT,
    borderRadius: borderRadius.full,
    padding: PADDING,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.deepGreen,
    letterSpacing: 0.3,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
});
