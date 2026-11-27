import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { triggerHaptic } from '../../utils/animation';

const SPECIALITY_SUGGESTIONS = [
  'Karnataka & Udupi Meals',
  'North Indian Homestyle',
  'Satvik & Diabetic-Friendly',
  'Millet & Traditional Dabbas',
  'Bengali & Coastal Seafood',
  'Healthy High-Protein Bowls',
];

export const CookSignupScreen: React.FC = () => {
  const { profile, registerCook, signOut } = useAuth();

  // Multi-step form step: 1 = Details & FSSAI, 2 = Kitchen Location, 3 = Photo & Verification
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1 Fields
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [kitchenName, setKitchenName] = useState('');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [speciality, setSpeciality] = useState('Karnataka & Udupi Meals');

  // Step 2 Fields
  const [kitchenAddress, setKitchenAddress] = useState(profile?.address || '');
  const [lat, setLat] = useState<number | undefined>(profile?.lat || 12.9784);
  const [lng, setLng] = useState<number | undefined>(profile?.lng || 77.6408);
  const [detectingLocation, setDetectingLocation] = useState(false);

  // Step 3 Fields
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  // State
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Step 1 Validation
  const handleNextStep1 = () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorText('Please enter your full legal name.');
      return;
    }
    if (!kitchenName.trim() || kitchenName.trim().length < 2) {
      setErrorText('Please enter your home kitchen or brand name.');
      return;
    }
    const cleanFssai = fssaiNumber.replace(/\D/g, '');
    if (cleanFssai.length !== 14) {
      setErrorText('FSSAI number must be exactly 14 digits (e.g. 11223344556677).');
      return;
    }
    if (!speciality.trim()) {
      setErrorText('Please specify your cooking speciality.');
      return;
    }

    triggerHaptic();
    setErrorText(null);
    setCurrentStep(2);
  };

  // Step 2 Validation & Location detection
  const handleDetectLocation = async () => {
    triggerHaptic();
    setDetectingLocation(true);
    setErrorText(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow GPS access or enter your kitchen address manually.'
        );
        setDetectingLocation(false);
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLat(pos.coords.latitude);
      setLng(pos.coords.longitude);

      const reverse = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      if (reverse && reverse.length > 0) {
        const place = reverse[0];
        const formatted = [
          place.name,
          place.street,
          place.subregion,
          place.city,
          place.postalCode,
        ]
          .filter(Boolean)
          .join(', ');
        setKitchenAddress(formatted || `${place.subregion || 'Indiranagar'}, Bengaluru`);
      }
    } catch (err: any) {
      console.warn('Location detection failed:', err);
      Alert.alert('Notice', 'Could not detect GPS. Please enter your kitchen address manually.');
    } finally {
      setDetectingLocation(false);
    }
  };

  const handleNextStep2 = () => {
    if (!kitchenAddress.trim() || kitchenAddress.trim().length < 5) {
      setErrorText('Please provide your complete kitchen address.');
      return;
    }
    triggerHaptic();
    setErrorText(null);
    setCurrentStep(3);
  };

  // Step 3: Photo Pickers
  const pickFromGallery = async () => {
    triggerHaptic();
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Gallery access is needed to upload your kitchen photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
        setErrorText(null);
      }
    } catch (e: any) {
      Alert.alert('Upload Error', e.message || 'Could not select photo.');
    }
  };

  const takeWithCamera = async () => {
    triggerHaptic();
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Camera access is needed to capture your kitchen.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
        setErrorText(null);
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e.message || 'Could not launch camera.');
    }
  };

  // Final Submit
  const handleFinalSubmit = async () => {
    if (!photoUri) {
      setErrorText('Please upload a clear photo of your kitchen cooking area.');
      return;
    }

    triggerHaptic();
    setErrorText(null);
    setSubmitting(true);

    const result = await registerCook({
      full_name: fullName.trim(),
      kitchen_name: kitchenName.trim(),
      kitchen_address: kitchenAddress.trim(),
      lat: lat || 12.9784,
      lng: lng || 77.6408,
      fssai_number: fssaiNumber.replace(/\D/g, '').trim(),
      speciality: speciality.trim(),
      kitchen_photo_uri: photoUri,
    });

    setSubmitting(false);

    if (!result.success) {
      setErrorText(result.message || 'Failed to submit kitchen registration. Please try again.');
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
          {/* Top Bar with Sign Out */}
          <View style={styles.topBar}>
            <Badge label="HOME CHEF ONBOARDING" variant="saffron" size="sm" icon="restaurant-outline" />
            <Button
              title="Sign Out"
              variant="ghost"
              size="sm"
              onPress={signOut}
              icon={<Ionicons name="log-out-outline" size={15} color={tokens.muted} />}
            />
          </View>

          {/* Progress Bar (3 Steps) */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressStepCount}>Step {currentStep} of 3</Text>
              <Text style={styles.progressStepTitle}>
                {currentStep === 1
                  ? 'Kitchen & FSSAI Details'
                  : currentStep === 2
                  ? 'Kitchen Location'
                  : 'Kitchen Hygiene Photo'}
              </Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: currentStep === 1 ? '33%' : currentStep === 2 ? '66%' : '100%' },
                ]}
              />
            </View>
          </View>

          {/* Form Card */}
          <Card style={styles.card} padding="lg">
            {/* STEP 1: Kitchen & FSSAI Details */}
            {currentStep === 1 && (
              <>
                <Text style={styles.stepTitle}>Tell us about your home kitchen</Text>
                <Text style={styles.stepSubtitle}>
                  We require your 14-digit FSSAI number to ensure trust and food safety for our diners.
                </Text>

                {/* Full Name */}
                <Text style={styles.fieldLabel}>Your Full Name (Chef) *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={18} color={tokens.saffron} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Sunita Rao"
                    placeholderTextColor={tokens.muted}
                    value={fullName}
                    onChangeText={(val) => {
                      setFullName(val);
                      if (errorText) setErrorText(null);
                    }}
                    autoFocus
                  />
                </View>

                {/* Kitchen Name */}
                <Text style={styles.fieldLabel}>Home Kitchen / Brand Name *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="storefront-outline" size={18} color={tokens.saffron} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Aaji's Rasoi, Sunita's Kitchen"
                    placeholderTextColor={tokens.muted}
                    value={kitchenName}
                    onChangeText={(val) => {
                      setKitchenName(val);
                      if (errorText) setErrorText(null);
                    }}
                  />
                </View>

                {/* FSSAI Registration Number (14 digits) */}
                <Text style={styles.fieldLabel}>FSSAI Registration Number (14 Digits) *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={tokens.saffron} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="14-digit numeric registration"
                    placeholderTextColor={tokens.muted}
                    keyboardType="number-pad"
                    maxLength={14}
                    value={fssaiNumber}
                    onChangeText={(val) => {
                      setFssaiNumber(val.replace(/\D/g, ''));
                      if (errorText) setErrorText(null);
                    }}
                  />
                  {fssaiNumber.length === 14 && (
                    <Ionicons name="checkmark-circle" size={18} color={tokens.leafGreen} />
                  )}
                </View>
                <Text style={styles.fssaiHint}>
                  {fssaiNumber.length}/14 digits entered. Every kitchen on FoodRelay must possess a valid FSSAI registration.
                </Text>

                {/* Speciality */}
                <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Culinary Speciality *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="flame-outline" size={18} color={tokens.saffron} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Authentic Karnataka & Udupi Meals"
                    placeholderTextColor={tokens.muted}
                    value={speciality}
                    onChangeText={(val) => {
                      setSpeciality(val);
                      if (errorText) setErrorText(null);
                    }}
                  />
                </View>

                {/* Speciality Chips */}
                <View style={styles.chipsRow}>
                  {SPECIALITY_SUGGESTIONS.map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      selected={speciality === item}
                      onPress={() => setSpeciality(item)}
                    />
                  ))}
                </View>

                {errorText && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={tokens.error} />
                    <Text style={styles.errorText}>{errorText}</Text>
                  </View>
                )}

                <Button
                  title="Continue to Location"
                  variant="saffron"
                  size="lg"
                  fullWidth
                  onPress={handleNextStep1}
                  icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                  iconPosition="right"
                />
              </>
            )}

            {/* STEP 2: Kitchen Location */}
            {currentStep === 2 && (
              <>
                <Text style={styles.stepTitle}>Kitchen Location & Address</Text>
                <Text style={styles.stepSubtitle}>
                  Delivery partners will arrive at this address to pick up fresh meals.
                </Text>

                <View style={styles.addressHeaderRow}>
                  <Text style={styles.fieldLabel}>Kitchen Address *</Text>
                  <TouchableOpacity
                    style={styles.detectBtn}
                    onPress={handleDetectLocation}
                    disabled={detectingLocation}
                  >
                    {detectingLocation ? (
                      <ActivityIndicator size="small" color={tokens.saffronDark} />
                    ) : (
                      <>
                        <Ionicons name="locate" size={14} color={tokens.saffronDark} />
                        <Text style={styles.detectBtnText}>Detect GPS</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={[styles.inputContainer, styles.textAreaContainer]}>
                  <TextInput
                    style={styles.textArea}
                    placeholder="Door/Flat No., Building Name, Street, Landmark, Area, Bengaluru"
                    placeholderTextColor={tokens.muted}
                    value={kitchenAddress}
                    onChangeText={(val) => {
                      setKitchenAddress(val);
                      if (errorText) setErrorText(null);
                    }}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>

                {lat && lng ? (
                  <View style={styles.gpsCoordBox}>
                    <Ionicons name="navigate-circle" size={16} color={tokens.saffron} />
                    <Text style={styles.gpsCoordText}>
                      Kitchen Pin: {lat.toFixed(4)}, {lng.toFixed(4)}
                    </Text>
                  </View>
                ) : null}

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
                    size="md"
                    onPress={() => {
                      setErrorText(null);
                      setCurrentStep(1);
                    }}
                    icon={<Ionicons name="arrow-back" size={16} color={tokens.text} />}
                    style={{ flex: 1 }}
                  />

                  <Button
                    title="Continue to Photo"
                    variant="saffron"
                    size="md"
                    onPress={handleNextStep2}
                    icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
                    iconPosition="right"
                    style={{ flex: 2 }}
                  />
                </View>
              </>
            )}

            {/* STEP 3: Kitchen Hygiene Photo & Final Submit */}
            {currentStep === 3 && (
              <>
                <Text style={styles.stepTitle}>Kitchen Hygiene Photo</Text>
                <Text style={styles.stepSubtitle}>
                  Upload a photo of your cooking stove and preparation counter. Stored securely in our private verification bucket.
                </Text>

                {/* Photo Preview / Upload Area */}
                {photoUri ? (
                  <View style={styles.previewContainer}>
                    <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                    <TouchableOpacity
                      style={styles.changePhotoBtn}
                      onPress={() => setPhotoUri(null)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.changePhotoText}>Remove & Retake</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <Ionicons name="camera-outline" size={44} color={tokens.saffron} />
                    <Text style={styles.uploadHead}>Take or upload a kitchen photo</Text>
                    <Text style={styles.uploadSub}>
                      Ensure clean counters, gas stove, and well-lit surroundings.
                    </Text>

                    <View style={styles.pickerBtnsRow}>
                      <Button
                        title="Take Photo"
                        variant="secondary"
                        size="sm"
                        onPress={takeWithCamera}
                        icon={<Ionicons name="camera" size={16} color={tokens.deepGreen} />}
                      />

                      <Button
                        title="Gallery"
                        variant="secondary"
                        size="sm"
                        onPress={pickFromGallery}
                        icon={<Ionicons name="images" size={16} color={tokens.deepGreen} />}
                      />
                    </View>
                  </View>
                )}

                {/* Audit Notice */}
                <View style={styles.auditNoticeBox}>
                  <Ionicons name="shield-checkmark" size={18} color={tokens.leafGreen} />
                  <Text style={styles.auditNoticeText}>
                    Our food safety team inspects your FSSAI certificate and kitchen photo within 1–3 hours before kitchen activation.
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
                    size="md"
                    onPress={() => {
                      setErrorText(null);
                      setCurrentStep(2);
                    }}
                    disabled={submitting}
                    icon={<Ionicons name="arrow-back" size={16} color={tokens.text} />}
                    style={{ flex: 1 }}
                  />

                  <Button
                    title="Submit Kitchen"
                    variant="saffron"
                    size="md"
                    loading={submitting}
                    onPress={handleFinalSubmit}
                    icon={<Ionicons name="checkmark-done" size={18} color="#FFFFFF" />}
                    iconPosition="right"
                    style={{ flex: 2 }}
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
    backgroundColor: tokens.warmCream,
  },
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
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
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: tokens.saffron,
  },
  progressStepTitle: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: tokens.muted,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: tokens.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: tokens.saffron,
    borderRadius: 3,
  },
  card: {
    marginBottom: spacing.md,
  },
  stepTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.text,
    marginBottom: 4,
  },
  stepSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  fieldLabel: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.text,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: tokens.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: tokens.text,
  },
  fssaiHint: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    marginBottom: 10,
    marginTop: -6,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  addressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.saffronLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  detectBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 11,
    color: tokens.saffronDark,
  },
  textAreaContainer: {
    alignItems: 'flex-start',
    paddingVertical: 8,
    marginBottom: 10,
  },
  textArea: {
    width: '100%',
    minHeight: 80,
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: tokens.text,
  },
  gpsCoordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    marginBottom: 16,
  },
  gpsCoordText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: tokens.saffron,
  },
  previewContainer: {
    position: 'relative',
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: 16,
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: borderRadius.md,
  },
  changePhotoBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  changePhotoText: {
    fontFamily: 'Poppins-Medium',
    color: '#FFFFFF',
    fontSize: 12,
  },
  uploadPlaceholder: {
    borderWidth: 2,
    borderColor: tokens.border,
    borderStyle: 'dashed',
    borderRadius: borderRadius.md,
    padding: 20,
    alignItems: 'center',
    backgroundColor: tokens.surfaceSubtle,
    marginBottom: 16,
  },
  uploadHead: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: tokens.text,
    marginTop: 8,
  },
  uploadSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 12,
  },
  pickerBtnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  auditNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.freshMint,
    padding: 12,
    borderRadius: borderRadius.sm,
    marginBottom: 16,
  },
  auditNoticeText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: tokens.deepGreen,
    flex: 1,
    lineHeight: 17,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.sm,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: tokens.error,
    flex: 1,
  },
  stepBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
});
