import React, { useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { useReduceMotion } from '../../utils/animation';

interface SplashScreenProps {
  onFinish?: () => void;
}

export const AnimatedSplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const scale = useSharedValue(0.7);
  const opacity = useSharedValue(0);
  const textTranslateY = useSharedValue(20);
  const textOpacity = useSharedValue(0);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion) {
      scale.value = 1;
      opacity.value = 1;
      textOpacity.value = 1;
      textTranslateY.value = 0;
    } else {
      // Under 400ms animation steps as requested
      opacity.value = withTiming(1, { duration: 350 });
      scale.value = withSpring(1, { damping: 14, stiffness: 200 });

      textTranslateY.value = withTiming(0, {
        duration: 350,
        easing: Easing.out(Easing.cubic),
      });
      textOpacity.value = withTiming(1, { duration: 350 });
    }

    if (onFinish) {
      const timer = setTimeout(() => {
        onFinish();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [reduceMotion, onFinish]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  return (
    <LinearGradient
      colors={[tokens.deepGreen, tokens.leafGreen]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <Animated.View style={[styles.emblemContainer, logoAnimatedStyle]}>
        <View style={styles.glowRing}>
          <View style={styles.emblemCircle}>
            <Ionicons name="leaf" size={42} color={tokens.deepGreen} />
          </View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.textContainer, textAnimatedStyle]}>
        <Text style={styles.brandTitle}>
          Food<Text style={styles.brandAccent}>Relay</Text>
        </Text>
        <Text style={styles.tagline}>Ghar ka khana, healthy and delivered</Text>
      </Animated.View>

      <View style={styles.footerNote}>
        <Text style={styles.footerText}>100% Home Cooked • Verified Chefs</Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emblemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  glowRing: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: tokens.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  textContainer: {
    alignItems: 'center',
  },
  brandTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 38,
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  brandAccent: {
    color: tokens.saffron,
  },
  tagline: {
    fontFamily: 'Poppins-Medium',
    fontSize: 15,
    color: tokens.freshMint,
    marginTop: 6,
    textAlign: 'center',
  },
  footerNote: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.75)',
    letterSpacing: 0.5,
  },
});
