import { AccessibilityInfo } from 'react-native';
import { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';

export const ANIMATION_DURATION = {
  instant: 100,
  fast: 200,
  normal: 300, // Strictly under 400ms
  smooth: 350,
};

export const useReduceMotion = () => {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );
    return () => {
      subscription.remove();
    };
  }, []);

  return reduceMotion;
};

export const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
  try {
    Haptics.impactAsync(style);
  } catch {
    // Non-blocking fallback on unsupported web/simulators
  }
};
