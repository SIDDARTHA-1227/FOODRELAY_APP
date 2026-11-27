import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { colors, typography } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export const PhoneLoginScreen: React.FC = () => {
  const { sendOtp, verifyOtp, demoLogin } = useAuth();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const cleanPhone = phoneNumber.replace(/\D/g, '');

  const handleSendOtp = async () => {
    if (cleanPhone.length !== 10) {
      setFeedback('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setFeedback(null);
    setLoading(true);

    const result = await sendOtp(cleanPhone);
    setLoading(false);

    if (result.success) {
      setStep('otp');
      if (result.message) {
        setFeedback(result.message);
      }
    } else {
      setFeedback(result.message || 'Failed to send OTP. Please check your connection.');
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length < 6) {
      setFeedback('Please enter the 6-digit verification code.');
      return;
    }

    setFeedback(null);
    setLoading(true);

    const result = await verifyOtp(cleanPhone, otp);
    setLoading(false);

    if (!result.success) {
      setFeedback(result.message || 'Invalid OTP. Please try again or use 123456 for demo.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Banner */}
        <View style={styles.heroSection}>
          <View style={styles.badgeContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="leaf" size={28} color={colors.cream.card} />
            </View>
          </View>
          <Text style={styles.brandTitle}>Food<Text style={styles.brandAccent}>Relay</Text></Text>
          <Text style={styles.heroTagline}>Ghar ka khana, crafted with love.</Text>
          <Text style={styles.heroSubtext}>
            Connect with verified local home chefs preparing wholesome, authentic home-style meals.
          </Text>
        </View>

        {/* Card Form */}
        <View style={styles.card}>
          {step === 'phone' ? (
            <>
              <Text style={styles.formTitle}>Enter your mobile number</Text>
              <Text style={styles.formSubtitle}>
                We will send an OTP via SMS to verify your account.
              </Text>

              {/* Phone Input Box */}
              <View style={styles.phoneInputRow}>
                <View style={styles.countryCodeBadge}>
                  <Text style={styles.flagEmoji}>🇮🇳</Text>
                  <Text style={styles.countryCodeText}>+91</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="98765 43210"
                  placeholderTextColor={colors.text.muted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phoneNumber}
                  onChangeText={(text) => {
                    setPhoneNumber(text);
                    if (feedback) setFeedback(null);
                  }}
                  autoFocus
                />
              </View>

              {feedback && (
                <View style={styles.feedbackBox}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.status.warning} />
                  <Text style={styles.feedbackText}>{feedback}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  cleanPhone.length !== 10 && styles.disabledBtn,
                ]}
                onPress={handleSendOtp}
                disabled={loading || cleanPhone.length !== 10}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={colors.text.inverse} />
                ) : (
                  <>
                    <Text style={styles.primaryBtnText}>Get OTP</Text>
                    <Ionicons name="arrow-forward" size={18} color={colors.text.inverse} />
                  </>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.otpHeaderRow}>
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    setStep('phone');
                    setOtp('');
                    setFeedback(null);
                  }}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.green.primary} />
                </TouchableOpacity>
                <Text style={styles.formTitle}>Verify with OTP</Text>
              </View>

              <Text style={styles.formSubtitle}>
                Sent to <Text style={styles.boldPhone}>+91 {cleanPhone}</Text>
              </Text>

              <TextInput
                style={styles.otpInput}
                placeholder="• • • • • •"
                placeholderTextColor={colors.text.muted}
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={(val) => {
                  setOtp(val);
                  if (feedback) setFeedback(null);
                }}
                autoFocus
              />

              <View style={styles.demoHintBox}>
                <Ionicons name="bulb-outline" size={16} color={colors.green.primary} />
                <Text style={styles.demoHintText}>
                  Testing? Enter demo code <Text style={styles.demoCodeBold}>123456</Text> to verify instantly.
                </Text>
              </View>

              {feedback && (
                <View style={styles.feedbackBox}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.status.warning} />
                  <Text style={styles.feedbackText}>{feedback}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  otp.trim().length < 6 && styles.disabledBtn,
                ]}
                onPress={handleVerifyOtp}
                disabled={loading || otp.trim().length < 6}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={colors.text.inverse} />
                ) : (
                  <Text style={styles.primaryBtnText}>Verify & Proceed</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* Quick Demo Mode */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR EXPLORE RIGHT AWAY</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.demoBtn}
            onPress={() => demoLogin()}
            activeOpacity={0.8}
          >
            <Ionicons name="flash-outline" size={18} color={colors.green.primary} />
            <Text style={styles.demoBtnText}>Instant Demo (Select Role Directly)</Text>
          </TouchableOpacity>
        </View>

        {/* Value Props & Trust Badges */}
        <View style={styles.trustFooter}>
          <View style={styles.trustItem}>
            <Ionicons name="shield-checkmark" size={16} color={colors.green.secondary} />
            <Text style={styles.trustText}>Verified Kitchens</Text>
          </View>
          <View style={styles.trustDot} />
          <View style={styles.trustItem}>
            <Ionicons name="nutrition" size={16} color={colors.green.secondary} />
            <Text style={styles.trustText}>Zero Preservatives</Text>
          </View>
          <View style={styles.trustDot} />
          <View style={styles.trustItem}>
            <Ionicons name="heart" size={16} color={colors.green.secondary} />
            <Text style={styles.trustText}>Authentic Recipes</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: colors.cream.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
    justifyContent: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  badgeContainer: {
    marginBottom: 12,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.green.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.green.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.green.primary,
    letterSpacing: -0.8,
  },
  brandAccent: {
    color: colors.terracotta.primary,
  },
  heroTagline: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 4,
  },
  heroSubtext: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.cream.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.cream.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  formSubtitle: {
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 4,
    marginBottom: 16,
  },
  boldPhone: {
    fontWeight: '700',
    color: colors.green.primary,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.cream.border,
    borderRadius: 12,
    backgroundColor: colors.cream.surface,
    paddingHorizontal: 12,
    height: 52,
    marginBottom: 14,
  },
  countryCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: colors.cream.border,
  },
  flagEmoji: {
    fontSize: 16,
  },
  countryCodeText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text.primary,
  },
  phoneInput: {
    flex: 1,
    paddingLeft: 12,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  otpInput: {
    borderWidth: 1.5,
    borderColor: colors.green.accent,
    borderRadius: 12,
    backgroundColor: colors.cream.surface,
    height: 56,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 8,
    color: colors.green.primary,
    marginBottom: 12,
  },
  demoHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.green.light,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  demoHintText: {
    fontSize: 12,
    color: colors.green.primary,
    flex: 1,
  },
  demoCodeBold: {
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  feedbackText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
  },
  primaryBtn: {
    backgroundColor: colors.green.primary,
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
    gap: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.cream.border,
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.muted,
    letterSpacing: 0.5,
  },
  demoBtn: {
    backgroundColor: colors.green.light,
    borderWidth: 1,
    borderColor: colors.green.accent,
    borderRadius: 12,
    height: 46,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  demoBtnText: {
    color: colors.green.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  trustFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trustText: {
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  trustDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.text.muted,
  },
});
