import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { useAuth } from '../../context/AuthContext';
import { ENABLE_DEMO_MODE } from '../../api/supabase';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { useReduceMotion, triggerHaptic } from '../../utils/animation';

const { width } = Dimensions.get('window');

// Individual floating bobbing food emoji/shape
const FloatingEmoji: React.FC<{
  emoji: string;
  initialX: number;
  initialY: number;
  duration?: number;
  offsetY?: number;
}> = ({ emoji, initialX, initialY, duration = 2000, offsetY = 12 }) => {
  const transY = useSharedValue(0);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (!reduceMotion) {
      transY.value = withRepeat(
        withSequence(
          withTiming(-offsetY, {
            duration,
            easing: Easing.inOut(Easing.quad),
          }),
          withTiming(offsetY, {
            duration,
            easing: Easing.inOut(Easing.quad),
          })
        ),
        -1,
        true
      );
    }
  }, [reduceMotion, duration, offsetY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: transY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.floatingItem,
        { left: initialX, top: initialY },
        animatedStyle,
      ]}
      pointerEvents="none"
    >
      <Text style={styles.floatingEmojiText}>{emoji}</Text>
    </Animated.View>
  );
};

export const WelcomeAuthScreen: React.FC = () => {
  const { sendOtp, verifyOtp, demoLogin } = useAuth();
  const reduceMotion = useReduceMotion();

  const [step, setStep] = useState<'welcome' | 'phone' | 'otp'>('welcome');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // 30-second resend timer
  const [resendTimer, setResendTimer] = useState(30);
  const timerRef = useRef<any>(null);

  // Slide-up animation for "Get Started"
  const getStartedSlide = useSharedValue(reduceMotion ? 0 : 30);
  const getStartedOpacity = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!reduceMotion) {
      getStartedSlide.value = withTiming(0, { duration: 350 });
      getStartedOpacity.value = withTiming(1, { duration: 350 });
    }
  }, [reduceMotion]);

  const cleanPhone = phoneNumber.replace(/\D/g, '');

  useEffect(() => {
    if (step === 'otp') {
      startResendCountdown();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step]);

  const startResendCountdown = () => {
    setResendTimer(30);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async () => {
    if (cleanPhone.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setErrorMessage(null);
    setSuccessNotice(null);
    setLoading(true);

    const result = await sendOtp(cleanPhone);
    setLoading(false);

    if (result.success) {
      setStep('otp');
      if (result.message) {
        setSuccessNotice(result.message);
      }
    } else {
      setErrorMessage(result.message || 'Failed to send OTP. Please try again.');
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || resending) return;
    setErrorMessage(null);
    setSuccessNotice(null);
    setResending(true);

    const result = await sendOtp(cleanPhone);
    setResending(false);

    if (result.success) {
      startResendCountdown();
      setSuccessNotice('New verification code sent to +91 ' + cleanPhone);
    } else {
      setErrorMessage(result.message || 'Could not resend OTP. Please wait.');
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length !== 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setErrorMessage(null);
    setSuccessNotice(null);
    setLoading(true);

    const result = await verifyOtp(cleanPhone, otp.trim());
    setLoading(false);

    if (!result.success) {
      setErrorMessage(result.message || 'Invalid verification code. Please check and try again.');
    }
  };

  const getStartedAnimatedStyle = useAnimatedStyle(() => ({
    opacity: getStartedOpacity.value,
    transform: [{ translateY: getStartedSlide.value }],
  }));

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* STEP 1: WELCOME HERO (With floating food emojis and Get Started button) */}
          {step === 'welcome' && (
            <View style={styles.welcomeHeroContainer}>
              {/* Top Brand Pill */}
              <View style={styles.topBrandPill}>
                <Ionicons name="leaf" size={16} color={tokens.leafGreen} />
                <Text style={styles.topBrandPillText}>FoodRelay</Text>
                <View style={styles.verifiedDot} />
                <Text style={styles.topBrandSub}>Healthy & Homestyle</Text>
              </View>

              {/* Hero Illustration Area with Floating Bobbing Food Shapes */}
              <View style={styles.heroIllustrationArea}>
                <View style={styles.heroBackdropCircle} />
                <View style={styles.heroMiddleCircle} />

                {/* Floating Bobbing Food Emojis */}
                <FloatingEmoji emoji="🥗" initialX={20} initialY={15} duration={1900} offsetY={10} />
                <FloatingEmoji emoji="🍲" initialX={width - 100} initialY={25} duration={2200} offsetY={12} />
                <FloatingEmoji emoji="🥑" initialX={35} initialY={130} duration={1800} offsetY={8} />
                <FloatingEmoji emoji="🌿" initialX={width - 90} initialY={125} duration={2100} offsetY={10} />
                <FloatingEmoji emoji="🥣" initialX={width / 2 - 25} initialY={5} duration={2000} offsetY={9} />

                {/* Center Hero Icon */}
                <View style={styles.heroCenterEmblem}>
                  <Ionicons name="restaurant" size={46} color={tokens.deepGreen} />
                </View>
              </View>

              {/* Tagline & Copy */}
              <View style={styles.heroTextSection}>
                <Badge
                  label="100% Verified Home Chefs"
                  variant="mint"
                  icon="shield-checkmark"
                  style={styles.heroBadge}
                />
                <Text style={styles.heroDisplayTitle}>
                  Ghar ka khana,{'\n'}
                  <Text style={styles.heroTitleAccent}>healthy & delivered</Text>
                </Text>
                <Text style={styles.heroSubtitle}>
                  Wholesome, nourishing meals prepared fresh daily with zero palm oil by passionate home cooks right in your neighborhood.
                </Text>
              </View>

              {/* Slide-up Get Started CTA */}
              <Animated.View style={[styles.getStartedContainer, getStartedAnimatedStyle]}>
                <Button
                  title="Get Started"
                  variant="primary"
                  size="lg"
                  fullWidth
                  icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                  iconPosition="right"
                  onPress={() => {
                    triggerHaptic();
                    setStep('phone');
                  }}
                />

                <Text style={styles.secureLoginHint}>
                  Fast mobile OTP sign in • No passwords needed
                </Text>
              </Animated.View>

              {/* Quick Demo Access if ENABLE_DEMO_MODE */}
              {ENABLE_DEMO_MODE && (
                <View style={styles.demoShortcutRow}>
                  <TouchableOpacity
                    onPress={() => demoLogin('customer')}
                    style={styles.demoShortcutPill}
                  >
                    <Ionicons name="flash" size={12} color={tokens.saffron} />
                    <Text style={styles.demoShortcutText}>Explore Demo</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* STEP 2: PHONE NUMBER ENTRY */}
          {step === 'phone' && (
            <View style={styles.formSection}>
              {/* Back to Welcome */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => {
                  setStep('welcome');
                  setErrorMessage(null);
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={20} color={tokens.text} />
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              <Card style={styles.formCard} padding="lg">
                <Text style={styles.formTitle}>Enter your mobile number</Text>
                <Text style={styles.formSubtitle}>
                  We will send a 6-digit OTP code to verify your phone.
                </Text>

                <Input
                  label="10-Digit Mobile Number"
                  value={phoneNumber}
                  onChangeText={(val) => {
                    setPhoneNumber(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                  autoFocus
                  error={errorMessage}
                  leftAccessory={
                    <View style={styles.countryCodeBadge}>
                      <Text style={styles.flagEmoji}>🇮🇳</Text>
                      <Text style={styles.countryCodeText}>+91</Text>
                    </View>
                  }
                />

                <Button
                  title="Get Verification Code"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  disabled={cleanPhone.length !== 10}
                  onPress={handleSendOtp}
                  icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                  iconPosition="right"
                />

                {ENABLE_DEMO_MODE && (
                  <View style={styles.demoCodeHint}>
                    <Ionicons name="information-circle" size={14} color={tokens.saffronDark} />
                    <Text style={styles.demoCodeHintText}>
                      Demo Mode active: you can verify with test code <Text style={{ fontWeight: 'bold' }}>123456</Text>.
                    </Text>
                  </View>
                )}
              </Card>
            </View>
          )}

          {/* STEP 3: OTP VERIFICATION */}
          {step === 'otp' && (
            <View style={styles.formSection}>
              {/* Back to Phone */}
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => {
                  setStep('phone');
                  setOtp('');
                  setErrorMessage(null);
                  setSuccessNotice(null);
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={20} color={tokens.text} />
                <Text style={styles.backButtonText}>Change Number</Text>
              </TouchableOpacity>

              <Card style={styles.formCard} padding="lg">
                <Text style={styles.formTitle}>Enter 6-Digit Code</Text>
                <Text style={styles.formSubtitle}>
                  Sent to <Text style={styles.boldPhone}>+91 {cleanPhone}</Text>
                </Text>

                <Input
                  label="6-Digit Verification Code"
                  value={otp}
                  onChangeText={(val) => {
                    setOtp(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  error={errorMessage}
                  leftAccessory={<Ionicons name="key-outline" size={18} color={tokens.leafGreen} />}
                />

                {successNotice && (
                  <View style={styles.successBanner}>
                    <Ionicons name="checkmark-circle" size={16} color={tokens.leafGreen} />
                    <Text style={styles.successText}>{successNotice}</Text>
                  </View>
                )}

                {/* Resend Timer */}
                <View style={styles.resendRow}>
                  {resendTimer > 0 ? (
                    <Text style={styles.timerText}>
                      Resend code in <Text style={styles.timerBold}>{resendTimer}s</Text>
                    </Text>
                  ) : (
                    <TouchableOpacity
                      onPress={handleResendOtp}
                      disabled={resending}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.resendActiveText}>Resend OTP</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <Button
                  title="Verify & Continue"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  disabled={otp.trim().length !== 6}
                  onPress={handleVerifyOtp}
                />
              </Card>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.warmCream,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  welcomeHeroContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  topBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: spacing.lg,
    gap: 6,
  },
  topBrandPillText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.deepGreen,
  },
  verifiedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: tokens.leafGreen,
  },
  topBrandSub: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    color: tokens.deepGreen,
  },
  heroIllustrationArea: {
    width: width - 48,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: spacing.sm,
  },
  heroBackdropCircle: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#DCFCE7',
  },
  heroMiddleCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#DCFCE7',
    opacity: 0.7,
  },
  heroCenterEmblem: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: tokens.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
    borderWidth: 2,
    borderColor: tokens.freshMint,
  },
  floatingItem: {
    position: 'absolute',
    backgroundColor: tokens.surface,
    padding: 8,
    borderRadius: borderRadius.full,
    ...shadows.soft,
    borderWidth: 1,
    borderColor: tokens.borderSubtle,
  },
  floatingEmojiText: {
    fontSize: 22,
  },
  heroTextSection: {
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  heroBadge: {
    marginBottom: spacing.xs,
  },
  heroDisplayTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 28,
    lineHeight: 36,
    color: tokens.text,
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  heroTitleAccent: {
    color: tokens.leafGreen,
  },
  heroSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    lineHeight: 21,
    color: tokens.muted,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  getStartedContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  secureLoginHint: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    marginTop: spacing.sm,
  },
  demoShortcutRow: {
    marginTop: spacing.md,
  },
  demoShortcutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.saffronLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  demoShortcutText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: tokens.saffronDark,
  },
  formSection: {
    width: '100%',
    paddingVertical: spacing.md,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  backButtonText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 14,
    color: tokens.text,
  },
  formCard: {
    width: '100%',
  },
  formTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.text,
    marginBottom: 4,
  },
  formSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
    marginBottom: spacing.lg,
    lineHeight: 19,
  },
  countryCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 6,
    borderRightWidth: 1,
    borderRightColor: tokens.border,
  },
  flagEmoji: {
    fontSize: 16,
  },
  countryCodeText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: tokens.text,
  },
  boldPhone: {
    fontFamily: 'Poppins-Bold',
    color: tokens.leafGreen,
  },
  resendRow: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  timerText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
  },
  timerBold: {
    fontFamily: 'Poppins-Bold',
    color: tokens.text,
  },
  resendActiveText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.leafGreen,
    textDecorationLine: 'underline',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.freshMint,
    padding: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  successText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: tokens.deepGreen,
    flex: 1,
  },
  demoCodeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.saffronLight,
    padding: spacing.xs,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  demoCodeHintText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.saffronDark,
    flex: 1,
  },
});
