import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../context/AuthContext';
import { VehicleType } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { triggerHaptic } from '../../utils/animation';

// Helper to compute age from DOB
const calculateAge = (birthDate: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

// Default DOB set to 22 years ago
const defaultDob = new Date();
defaultDob.setFullYear(defaultDob.getFullYear() - 22);

// Default licence expiry set to 3 years in the future
const defaultExpiry = new Date();
defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 3);

export const DeliverySignupScreen: React.FC = () => {
  const { profile, registerDelivery, signOut } = useAuth();

  // Multi-step: 1 = Personal & Age (18+), 2 = Vehicle Type, 3 = Licence (Skipped for Cycle), 4 = Emergency & Consent
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Personal & Age
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [dob, setDob] = useState<Date>(defaultDob);
  const [showDobPicker, setShowDobPicker] = useState(false);

  // Step 2: Vehicle
  const [vehicleType, setVehicleType] = useState<VehicleType>('Bike');
  const [vehicleNumber, setVehicleNumber] = useState('');

  // Step 3: Driving Licence (Motorized vehicles only)
  const [licenceNumber, setLicenceNumber] = useState('');
  const [licenceExpiry, setLicenceExpiry] = useState<Date>(defaultExpiry);
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [licencePhotoUri, setLicencePhotoUri] = useState<string | null>(null);

  // Step 4: Emergency & Consent
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  // State
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const age = calculateAge(dob);
  const isAdult = age >= 18;
  const isCycle = vehicleType === 'Cycle';

  // Step 1 Validation
  const handleNextStep1 = () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorText('Please enter your full legal name as per government ID.');
      return;
    }
    if (!isAdult) {
      setErrorText(
        `Underage restriction: You must be at least 18 years old to join as a delivery partner (calculated age: ${age} years).`
      );
      return;
    }
    triggerHaptic();
    setErrorText(null);
    setCurrentStep(2);
  };

  // Step 2 Validation
  const handleNextStep2 = () => {
    if (!isCycle) {
      const cleanReg = vehicleNumber.replace(/[^a-zA-Z0-9]/g, '');
      if (cleanReg.length < 6) {
        setErrorText('Please enter a valid vehicle registration number (e.g. KA01AB1234).');
        return;
      }
    }
    triggerHaptic();
    setErrorText(null);
    if (isCycle) {
      // Cycle riders skip Licence & Registration step!
      setCurrentStep(4);
    } else {
      setCurrentStep(3);
    }
  };

  // Step 3: Licence Pickers & Validation
  const pickLicencePhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Gallery access is needed to upload your licence photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setLicencePhotoUri(result.assets[0].uri);
        setErrorText(null);
        triggerHaptic();
      }
    } catch (e: any) {
      Alert.alert('Upload Error', e.message || 'Could not select photo.');
    }
  };

  const snapLicencePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Camera access is needed to capture your licence photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setLicencePhotoUri(result.assets[0].uri);
        setErrorText(null);
        triggerHaptic();
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e.message || 'Could not launch camera.');
    }
  };

  const handleNextStep3 = () => {
    if (!licenceNumber.trim() || licenceNumber.trim().length < 6) {
      setErrorText('Please enter your valid driving licence number.');
      return;
    }
    const today = new Date();
    if (licenceExpiry <= today) {
      setErrorText('Driving licence expiry date must be in the future.');
      return;
    }
    if (!licencePhotoUri) {
      setErrorText('Please upload a clear photo of your driving licence card.');
      return;
    }
    triggerHaptic();
    setErrorText(null);
    setCurrentStep(4);
  };

  // Step 4 Validation & Final Submit
  const handleFinalSubmit = async () => {
    const cleanEmergency = emergencyPhone.replace(/\D/g, '');
    if (cleanEmergency.length !== 10) {
      setErrorText('Please enter a valid 10-digit emergency contact phone number.');
      return;
    }
    if (!consentGiven) {
      setErrorText('You must accept the verification consent checkbox to proceed.');
      return;
    }

    triggerHaptic();
    setErrorText(null);
    setSubmitting(true);

    const result = await registerDelivery({
      full_name: fullName.trim(),
      dob: dob,
      vehicle_type: vehicleType,
      vehicle_number: isCycle ? undefined : vehicleNumber.toUpperCase().trim(),
      licence_number: isCycle ? undefined : licenceNumber.trim(),
      licence_expiry: isCycle ? undefined : licenceExpiry,
      licence_photo_uri: isCycle ? undefined : licencePhotoUri || undefined,
      emergency_contact: cleanEmergency,
      consent_given: true,
    });

    setSubmitting(false);

    if (!result.success) {
      setErrorText(result.message || 'Registration failed. Please check your connection.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Badge variant="mint" label="DELIVERY PARTNER" icon="bicycle" />
            </View>
            <TouchableOpacity
              style={styles.signOutBtn}
              onPress={() => {
                triggerHaptic();
                signOut();
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={15} color={tokens.muted} />
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>

          {/* Progress Bar (4 Steps) */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressStepCount}>
                Step {currentStep} of {isCycle ? '3' : '4'}
              </Text>
              <Text style={styles.progressStepTitle}>
                {currentStep === 1
                  ? 'Personal & 18+ Verification'
                  : currentStep === 2
                  ? 'Vehicle Selection'
                  : currentStep === 3
                  ? 'Driving Licence & Photo'
                  : 'Emergency & Consent'}
              </Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width:
                      currentStep === 1
                        ? '25%'
                        : currentStep === 2
                        ? '50%'
                        : currentStep === 3
                        ? '75%'
                        : '100%',
                  },
                ]}
              />
            </View>
          </View>

          {/* Main Card */}
          <Card style={styles.card}>
            {/* STEP 1: Personal & Age (18+) */}
            {currentStep === 1 && (
              <>
                <Text style={styles.stepTitle}>Personal Details & Age Check</Text>
                <Text style={styles.stepSubtitle}>
                  FoodRelay delivery partners must be at least 18 years old. We strictly enforce this for safety.
                </Text>

                {/* Full Name */}
                <Text style={styles.fieldLabel}>Your Full Legal Name *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={18} color={tokens.leafGreen} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Ramesh Kumar"
                    placeholderTextColor={tokens.muted}
                    value={fullName}
                    onChangeText={(val) => {
                      setFullName(val);
                      if (errorText) setErrorText(null);
                    }}
                    autoFocus
                  />
                </View>

                {/* Date of Birth */}
                <Text style={styles.fieldLabel}>Date of Birth (Must be 18+) *</Text>
                <TouchableOpacity
                  style={styles.datePickerBtn}
                  onPress={() => {
                    triggerHaptic();
                    setShowDobPicker(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="calendar-outline" size={18} color={tokens.leafGreen} />
                  <Text style={styles.datePickerBtnText}>
                    {dob.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                  <View style={styles.ageBadge}>
                    <Text style={styles.ageBadgeText}>{age} yrs old</Text>
                  </View>
                </TouchableOpacity>

                {/* Date Picker Modal */}
                {showDobPicker && (
                  <DateTimePicker
                    value={dob}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    maximumDate={new Date()}
                    onChange={(event: DateTimePickerEvent, selected?: Date) => {
                      setShowDobPicker(Platform.OS === 'ios');
                      if (selected) {
                        setDob(selected);
                        if (errorText) setErrorText(null);
                      }
                    }}
                  />
                )}

                {/* Age Validation Warning */}
                {!isAdult ? (
                  <View style={styles.underageBanner}>
                    <Ionicons name="warning" size={18} color={tokens.error} />
                    <Text style={styles.underageText}>
                      Age Requirement Failed: You must be at least 18 years old to deliver on FoodRelay (Calculated age: {age} years).
                    </Text>
                  </View>
                ) : (
                  <View style={styles.adultVerifiedBanner}>
                    <Ionicons name="checkmark-circle" size={16} color={tokens.leafGreen} />
                    <Text style={styles.adultVerifiedText}>
                      Age verified: {age} years old (Eligible for delivery fleet).
                    </Text>
                  </View>
                )}

                {errorText && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={tokens.error} />
                    <Text style={styles.errorText}>{errorText}</Text>
                  </View>
                )}

                <Button
                  title="Continue to Vehicle"
                  onPress={handleNextStep1}
                  disabled={!isAdult}
                  icon="arrow-forward"
                  iconPosition="right"
                  style={styles.ctaButton}
                />
              </>
            )}

            {/* STEP 2: Vehicle Selection */}
            {currentStep === 2 && (
              <>
                <Text style={styles.stepTitle}>Select Your Vehicle</Text>
                <Text style={styles.stepSubtitle}>
                  Choose what you will use to deliver home meals in your neighborhood.
                </Text>

                <View style={styles.vehicleCardsRow}>
                  {(['Bike', 'Scooter', 'Cycle'] as VehicleType[]).map((v) => {
                    const isSelected = vehicleType === v;
                    return (
                      <TouchableOpacity
                        key={v}
                        style={[styles.vehicleCard, isSelected && styles.vehicleCardActive]}
                        onPress={() => {
                          triggerHaptic();
                          setVehicleType(v);
                          if (errorText) setErrorText(null);
                        }}
                        activeOpacity={0.85}
                      >
                        <View style={[styles.vehicleIconCircle, isSelected && styles.vehicleIconCircleActive]}>
                          <Ionicons
                            name={v === 'Cycle' ? 'bicycle' : v === 'Scooter' ? 'speedometer-outline' : 'flash-outline'}
                            size={24}
                            color={isSelected ? tokens.leafGreen : tokens.muted}
                          />
                        </View>
                        <Text style={[styles.vehicleCardTitle, isSelected && styles.vehicleCardTitleActive]}>
                          {v}
                        </Text>
                        <Text style={styles.vehicleCardSub}>
                          {v === 'Cycle' ? 'No licence req.' : 'Motorized'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Exemption notice for Cycle */}
                {isCycle ? (
                  <View style={styles.cycleNoticeBox}>
                    <Ionicons name="information-circle" size={18} color={tokens.deepGreen} />
                    <Text style={styles.cycleNoticeText}>
                      Cycle Advantage: No driving licence or vehicle registration required! You will skip directly to emergency contact.
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Vehicle Registration Number *</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="car-outline" size={18} color={tokens.leafGreen} />
                      <TextInput
                        style={styles.textInput}
                        placeholder="e.g. KA01AB1234"
                        placeholderTextColor={tokens.muted}
                        autoCapitalize="characters"
                        value={vehicleNumber}
                        onChangeText={(val) => {
                          setVehicleNumber(val);
                          if (errorText) setErrorText(null);
                        }}
                      />
                    </View>
                    <Text style={styles.fssaiHint}>
                      Enter registration number as printed on your vehicle RC card.
                    </Text>
                  </>
                )}

                {errorText && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={tokens.error} />
                    <Text style={styles.errorText}>{errorText}</Text>
                  </View>
                )}

                <View style={styles.stepBtnRow}>
                  <Button
                    title="Back"
                    variant="ghost"
                    icon="arrow-back"
                    onPress={() => {
                      triggerHaptic();
                      setErrorText(null);
                      setCurrentStep(1);
                    }}
                    style={styles.backBtn}
                  />

                  <Button
                    title={isCycle ? 'Next: Emergency Contact' : 'Next: Licence'}
                    variant="primary"
                    icon="arrow-forward"
                    iconPosition="right"
                    onPress={handleNextStep2}
                    style={styles.nextBtnFlex}
                  />
                </View>
              </>
            )}

            {/* STEP 3: Driving Licence & Photo (Skipped for Cycle) */}
            {currentStep === 3 && (
              <>
                <Text style={styles.stepTitle}>Driving Licence Details</Text>
                <Text style={styles.stepSubtitle}>
                  Required for {vehicleType} riders. We verify that your licence is valid and active.
                </Text>

                {/* Licence Number */}
                <Text style={styles.fieldLabel}>Driving Licence Number *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="card-outline" size={18} color={tokens.leafGreen} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. DL1420110012345"
                    placeholderTextColor={tokens.muted}
                    autoCapitalize="characters"
                    value={licenceNumber}
                    onChangeText={(val) => {
                      setLicenceNumber(val);
                      if (errorText) setErrorText(null);
                    }}
                  />
                </View>

                {/* Expiry Date */}
                <Text style={styles.fieldLabel}>Licence Expiry Date (Must be in future) *</Text>
                <TouchableOpacity
                  style={styles.datePickerBtn}
                  onPress={() => {
                    triggerHaptic();
                    setShowExpiryPicker(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="calendar-outline" size={18} color={tokens.leafGreen} />
                  <Text style={styles.datePickerBtnText}>
                    {licenceExpiry.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={tokens.muted} />
                </TouchableOpacity>

                {showExpiryPicker && (
                  <DateTimePicker
                    value={licenceExpiry}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    minimumDate={new Date()}
                    onChange={(event: DateTimePickerEvent, selected?: Date) => {
                      setShowExpiryPicker(Platform.OS === 'ios');
                      if (selected) {
                        setLicenceExpiry(selected);
                        if (errorText) setErrorText(null);
                      }
                    }}
                  />
                )}

                {/* Licence Photo */}
                <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Licence Card Photo *</Text>
                {licencePhotoUri ? (
                  <View style={styles.previewContainer}>
                    <Image source={{ uri: licencePhotoUri }} style={styles.photoPreview} resizeMode="cover" />
                    <TouchableOpacity
                      style={styles.changePhotoBtn}
                      onPress={() => {
                        triggerHaptic();
                        setLicencePhotoUri(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.changePhotoText}>Remove & Retake</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <View style={styles.uploadIconCircle}>
                      <Ionicons name="camera-outline" size={28} color={tokens.leafGreen} />
                    </View>
                    <Text style={styles.uploadHead}>Upload front photo of your driving licence</Text>
                    <Text style={styles.uploadSub}>Make sure name, number, and validity dates are sharp.</Text>

                    <View style={styles.pickerBtnsRow}>
                      <Button
                        title="Take Photo"
                        variant="secondary"
                        size="sm"
                        icon="camera"
                        onPress={snapLicencePhoto}
                      />
                      <Button
                        title="Choose Gallery"
                        variant="secondary"
                        size="sm"
                        icon="images"
                        onPress={pickLicencePhoto}
                      />
                    </View>
                  </View>
                )}

                {errorText && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={tokens.error} />
                    <Text style={styles.errorText}>{errorText}</Text>
                  </View>
                )}

                <View style={styles.stepBtnRow}>
                  <Button
                    title="Back"
                    variant="ghost"
                    icon="arrow-back"
                    onPress={() => {
                      triggerHaptic();
                      setErrorText(null);
                      setCurrentStep(2);
                    }}
                    style={styles.backBtn}
                  />

                  <Button
                    title="Next: Final Step"
                    variant="primary"
                    icon="arrow-forward"
                    iconPosition="right"
                    onPress={handleNextStep3}
                    style={styles.nextBtnFlex}
                  />
                </View>
              </>
            )}

            {/* STEP 4: Emergency Contact & Mandatory Consent */}
            {currentStep === 4 && (
              <>
                <Text style={styles.stepTitle}>Emergency Contact & Verification</Text>
                <Text style={styles.stepSubtitle}>
                  Please provide a family or guardian phone number for road safety support.
                </Text>

                {/* Emergency Contact */}
                <Text style={styles.fieldLabel}>Emergency Contact Phone (10 digits) *</Text>
                <View style={styles.phoneInputRow}>
                  <View style={styles.countryCodeBadge}>
                    <Text style={styles.flagEmoji}>🇮🇳</Text>
                    <Text style={styles.countryCodeText}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneInput}
                    placeholder="98765 00000"
                    placeholderTextColor={tokens.muted}
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={emergencyPhone}
                    onChangeText={(val) => {
                      setEmergencyPhone(val);
                      if (errorText) setErrorText(null);
                    }}
                    autoFocus
                  />
                </View>

                {/* Consent Checkbox */}
                <TouchableOpacity
                  style={styles.consentRow}
                  onPress={() => {
                    triggerHaptic();
                    setConsentGiven(!consentGiven);
                    if (errorText) setErrorText(null);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, consentGiven && styles.checkboxActive]}>
                    {consentGiven && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                  </View>
                  <Text style={styles.consentText}>
                    I confirm that the details provided are genuine and consent to FoodRelay verifying my KYC and vehicle information exclusively for fleet onboarding safety.
                  </Text>
                </TouchableOpacity>

                {/* Security Privacy Notice */}
                <View style={styles.privacyNoticeBox}>
                  <Ionicons name="shield-checkmark" size={18} color={tokens.leafGreen} />
                  <Text style={styles.privacyNoticeText}>
                    Security Assurance: Your date of birth and licence details are strictly encrypted in private partner documents and never visible to customers or cooks.
                  </Text>
                </View>

                {errorText && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={tokens.error} />
                    <Text style={styles.errorText}>{errorText}</Text>
                  </View>
                )}

                <View style={styles.stepBtnRow}>
                  <Button
                    title="Back"
                    variant="ghost"
                    icon="arrow-back"
                    onPress={() => {
                      triggerHaptic();
                      setErrorText(null);
                      if (isCycle) setCurrentStep(2);
                      else setCurrentStep(3);
                    }}
                    disabled={submitting}
                    style={styles.backBtn}
                  />

                  <Button
                    title="Submit Application"
                    variant="primary"
                    icon="checkmark-done"
                    iconPosition="right"
                    loading={submitting}
                    disabled={submitting}
                    onPress={handleFinalSubmit}
                    style={styles.nextBtnFlex}
                  />
                </View>
              </>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.background,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#F1E9D6',
  },
  signOutText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.muted,
  },
  progressSection: {
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressStepCount: {
    fontFamily: fontFamilies.bold,
    fontSize: 12,
    color: tokens.leafGreen,
  },
  progressStepTitle: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    color: tokens.muted,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#F1E9D6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: tokens.leafGreen,
    borderRadius: 3,
  },
  card: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
  },
  stepTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    color: tokens.text,
    marginBottom: 4,
  },
  stepSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.muted,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  fieldLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EE',
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: fontFamilies.medium,
    fontSize: 15,
    color: tokens.text,
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7EE',
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    gap: 10,
    marginBottom: spacing.md,
  },
  datePickerBtnText: {
    flex: 1,
    fontFamily: fontFamilies.semiBold,
    fontSize: 15,
    color: tokens.text,
  },
  ageBadge: {
    backgroundColor: tokens.mint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ageBadgeText: {
    fontFamily: fontFamilies.bold,
    fontSize: 11,
    color: tokens.deepGreen,
  },
  underageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  underageText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.error,
    flex: 1,
    lineHeight: 17,
  },
  adultVerifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.mint,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  adultVerifiedText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  vehicleCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.md,
  },
  vehicleCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF7EE',
    borderWidth: 1.5,
    borderColor: '#E8DFC8',
    borderRadius: borderRadius.lg,
    paddingVertical: 16,
    paddingHorizontal: 6,
  },
  vehicleCardActive: {
    borderColor: tokens.leafGreen,
    backgroundColor: tokens.mint,
  },
  vehicleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  vehicleIconCircleActive: {
    backgroundColor: tokens.surface,
  },
  vehicleCardTitle: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    color: tokens.text,
  },
  vehicleCardTitleActive: {
    color: tokens.deepGreen,
    fontFamily: fontFamilies.bold,
  },
  vehicleCardSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: tokens.muted,
    marginTop: 2,
  },
  cycleNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.mint,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  cycleNoticeText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.deepGreen,
    flex: 1,
    lineHeight: 17,
  },
  fssaiHint: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginBottom: 10,
    marginTop: -6,
  },
  previewContainer: {
    position: 'relative',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.soft,
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: borderRadius.lg,
  },
  changePhotoBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  changePhotoText: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
  },
  uploadPlaceholder: {
    borderWidth: 2,
    borderColor: '#E8DFC8',
    borderStyle: 'dashed',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    backgroundColor: '#FAF7EE',
    marginBottom: spacing.md,
  },
  uploadIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: tokens.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadHead: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    color: tokens.text,
    textAlign: 'center',
  },
  uploadSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: spacing.md,
  },
  pickerBtnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    borderRadius: borderRadius.md,
    backgroundColor: '#FAF7EE',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  countryCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: tokens.surface,
    borderRightWidth: 1,
    borderRightColor: '#E8DFC8',
    gap: 4,
  },
  flagEmoji: {
    fontSize: 16,
  },
  countryCodeText: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
  },
  phoneInput: {
    flex: 1,
    fontFamily: fontFamilies.medium,
    fontSize: 15,
    color: tokens.text,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: spacing.md,
    paddingHorizontal: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: tokens.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: tokens.leafGreen,
    borderColor: tokens.leafGreen,
  },
  consentText: {
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    lineHeight: 17,
  },
  privacyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.mint,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  privacyNoticeText: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.deepGreen,
    flex: 1,
    lineHeight: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    color: tokens.error,
    flex: 1,
  },
  ctaButton: {
    marginTop: spacing.xs,
  },
  stepBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.xs,
  },
  backBtn: {
    flex: 1,
  },
  nextBtnFlex: {
    flex: 2,
  },
});
