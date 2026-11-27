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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { triggerHaptic } from '../../utils/animation';

const DIET_OPTIONS = [
  'All Food',
  'High Protein',
  'Low Oil',
  'Diabetic Friendly',
  'Vegan',
  'Millet Based',
];

export const CustomerSignupScreen: React.FC = () => {
  const { profile, registerCustomer } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [address, setAddress] = useState(profile?.address || profile?.delivery_address || '');
  const [areaName, setAreaName] = useState(profile?.area_name || 'Indiranagar');
  const [city, setCity] = useState(profile?.city || 'Bengaluru');
  const [lat, setLat] = useState<number | undefined>(profile?.lat || 12.9716);
  const [lng, setLng] = useState<number | undefined>(profile?.lng || 77.5946);
  const [dietPreference, setDietPreference] = useState<string>('All Food');

  const [detectingLocation, setDetectingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleDetectLocation = async () => {
    triggerHaptic();
    setDetectingLocation(true);
    setErrorText(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Needed',
          'Please grant location access or type your delivery address manually below.'
        );
        setDetectingLocation(false);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;
      setLat(latitude);
      setLng(longitude);

      const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (reverse && reverse.length > 0) {
        const place = reverse[0];
        const detectedArea = place.subregion || place.district || place.name || 'Local Neighborhood';
        const detectedCity = place.city || 'Bengaluru';
        const formatted = [
          place.name,
          place.street,
          place.subregion,
          place.city,
          place.postalCode,
        ]
          .filter(Boolean)
          .join(', ');

        setAreaName(detectedArea);
        setCity(detectedCity);
        setAddress(formatted || `${detectedArea}, ${detectedCity}`);
      }
    } catch (err: any) {
      console.warn('Location detection failed:', err);
      Alert.alert(
        'Could Not Detect Location',
        'Please enter your flat number, street and area manually below.'
      );
    } finally {
      setDetectingLocation(false);
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorText('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!address.trim() || address.trim().length < 5) {
      setErrorText('Please provide your complete delivery address for delivery partners.');
      return;
    }

    triggerHaptic();
    setErrorText(null);
    setSubmitting(true);

    const result = await registerCustomer({
      full_name: fullName.trim(),
      address: address.trim(),
      lat: lat || 12.9716,
      lng: lng || 77.5946,
      area_name: areaName,
      city: city,
      diet_preference: dietPreference,
    });

    setSubmitting(false);

    if (!result.success) {
      setErrorText(result.message || 'Could not save profile. Please try again.');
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
          <View style={styles.header}>
            <Badge label="CUSTOMER ONBOARDING" variant="mint" size="sm" icon="fast-food-outline" />
            <Text style={styles.title}>Complete Your Profile</Text>
            <Text style={styles.subtitle}>
              Set up your delivery address and preferences to discover the best home kitchens near you.
            </Text>
          </View>

          {/* Form Card */}
          <Card style={styles.card} padding="lg">
            {/* Full Name */}
            <Text style={styles.fieldLabel}>Full Name *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={18} color={tokens.leafGreen} />
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Aarav Sharma"
                placeholderTextColor={tokens.muted}
                value={fullName}
                onChangeText={(val) => {
                  setFullName(val);
                  if (errorText) setErrorText(null);
                }}
                autoFocus
              />
            </View>

            {/* Delivery Address Section */}
            <View style={styles.addressHeaderRow}>
              <Text style={styles.fieldLabel}>Delivery Address *</Text>
              <TouchableOpacity
                style={styles.detectBtn}
                onPress={handleDetectLocation}
                disabled={detectingLocation}
                activeOpacity={0.7}
              >
                {detectingLocation ? (
                  <ActivityIndicator size="small" color={tokens.deepGreen} />
                ) : (
                  <>
                    <Ionicons name="locate" size={14} color={tokens.deepGreen} />
                    <Text style={styles.detectBtnText}>Detect GPS</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={[styles.inputContainer, styles.textAreaContainer]}>
              <TextInput
                style={styles.textArea}
                placeholder="Flat / House No., Building Name, Street, Area"
                placeholderTextColor={tokens.muted}
                value={address}
                onChangeText={(val) => {
                  setAddress(val);
                  if (errorText) setErrorText(null);
                }}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {areaName ? (
              <View style={styles.detectedPill}>
                <Ionicons name="location-sharp" size={14} color={tokens.leafGreen} />
                <Text style={styles.detectedPillText}>
                  Area: {areaName}, {city}
                </Text>
              </View>
            ) : null}

            {/* Diet Preference Chips */}
            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
              Dietary Preference (Optional)
            </Text>
            <Text style={styles.fieldHint}>
              We will highlight matching meals on your home feed.
            </Text>

            <View style={styles.chipsRow}>
              {DIET_OPTIONS.map((opt) => (
                <Chip
                  key={opt}
                  label={opt}
                  selected={dietPreference === opt}
                  onPress={() => setDietPreference(opt)}
                />
              ))}
            </View>

            {/* Error Notice */}
            {errorText && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={tokens.error} />
                <Text style={styles.errorText}>{errorText}</Text>
              </View>
            )}

            {/* Submit Button */}
            <Button
              title="Start Ordering"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              onPress={handleSubmit}
              icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
              iconPosition="right"
            />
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
  header: {
    marginBottom: spacing.md,
    gap: 4,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: tokens.text,
    letterSpacing: -0.4,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
    lineHeight: 18,
  },
  card: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.text,
    marginBottom: 6,
  },
  fieldHint: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: tokens.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    marginBottom: 14,
    gap: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: tokens.text,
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
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  detectBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 11,
    color: tokens.deepGreen,
  },
  textAreaContainer: {
    alignItems: 'flex-start',
    paddingVertical: 8,
    marginBottom: 8,
  },
  textArea: {
    width: '100%',
    minHeight: 70,
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: tokens.text,
  },
  detectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    marginBottom: 14,
  },
  detectedPillText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12,
    color: tokens.leafGreen,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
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
});
