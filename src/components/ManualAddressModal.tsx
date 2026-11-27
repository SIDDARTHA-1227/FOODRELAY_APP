import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { colors } from '../theme/colors';
import { useLocation } from '../context/LocationContext';
import { Ionicons } from '@expo/vector-icons';

const POPULAR_NEIGHBORHOODS = [
  {
    area: 'Indiranagar',
    city: 'Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
    sampleAddress: '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
  },
  {
    area: 'Koramangala',
    city: 'Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
    sampleAddress: '4th Block, 80 Feet Road, Koramangala, Bengaluru - 560034',
  },
  {
    area: 'HSR Layout',
    city: 'Bengaluru',
    lat: 12.9121,
    lng: 77.6446,
    sampleAddress: 'Sector 2, 27th Main Rd, HSR Layout, Bengaluru - 560102',
  },
  {
    area: 'Malleshwaram',
    city: 'Bengaluru',
    lat: 13.0031,
    lng: 77.5643,
    sampleAddress: 'Margosa Road, 8th Cross, Malleshwaram, Bengaluru - 560003',
  },
  {
    area: 'Jayanagar',
    city: 'Bengaluru',
    lat: 12.9308,
    lng: 77.5838,
    sampleAddress: '4th Block, 10th Main, Jayanagar, Bengaluru - 560011',
  },
  {
    area: 'Whitefield',
    city: 'Bengaluru',
    lat: 12.9698,
    lng: 77.7500,
    sampleAddress: 'Inner Circle, Whitefield Main Road, Bengaluru - 560066',
  },
];

export const ManualAddressModal: React.FC = () => {
  const {
    isManualModalVisible,
    closeManualModal,
    formattedAddress,
    areaName,
    city,
    setManualLocation,
    detectLocation,
    isLoading,
  } = useLocation();

  const [inputAddress, setInputAddress] = useState(formattedAddress);
  const [selectedArea, setSelectedArea] = useState(areaName);

  useEffect(() => {
    setInputAddress(formattedAddress);
    setSelectedArea(areaName);
  }, [formattedAddress, areaName, isManualModalVisible]);

  if (!isManualModalVisible) return null;

  const handleSelectPreset = (p: typeof POPULAR_NEIGHBORHOODS[0]) => {
    setSelectedArea(p.area);
    setInputAddress(p.sampleAddress);
    setManualLocation(p.sampleAddress, p.area, p.city, p.lat, p.lng);
  };

  const handleSaveManual = () => {
    if (!inputAddress.trim()) return;
    const parts = inputAddress.split(',');
    const derivedArea = parts[0]?.trim() || 'Indiranagar';
    setManualLocation(inputAddress.trim(), derivedArea, city || 'Bengaluru');
  };

  const handleUseCurrentLocation = async () => {
    const success = await detectLocation();
    if (success) {
      closeManualModal();
    }
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible={isManualModalVisible}
      onRequestClose={closeManualModal}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Delivery Location</Text>
              <Text style={styles.subtitle}>Select your neighborhood to discover nearby kitchens</Text>
            </View>
            <TouchableOpacity onPress={closeManualModal} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Use GPS Button */}
          <TouchableOpacity
            style={styles.gpsButton}
            onPress={handleUseCurrentLocation}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.green.primary} />
            ) : (
              <>
                <View style={styles.gpsIconBg}>
                  <Ionicons name="navigate" size={16} color={colors.green.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gpsTitle}>Use Current Location</Text>
                  <Text style={styles.gpsSub}>Enable GPS for precise home distance calculation</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR ENTER MANUALLY</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Manual Input */}
          <View style={styles.inputContainer}>
            <Ionicons name="location-outline" size={18} color={colors.green.primary} />
            <TextInput
              style={styles.input}
              placeholder="Enter street, apartment, or neighborhood..."
              placeholderTextColor={colors.text.muted}
              value={inputAddress}
              onChangeText={setInputAddress}
            />
          </View>

          {/* Popular Neighborhood Presets */}
          <Text style={styles.presetsHeading}>Popular Neighborhoods in Bengaluru</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsScroll}
          >
            {POPULAR_NEIGHBORHOODS.map((item) => {
              const isSelected = selectedArea.toLowerCase() === item.area.toLowerCase();
              return (
                <TouchableOpacity
                  key={item.area}
                  style={[
                    styles.presetPill,
                    isSelected && styles.presetPillActive,
                  ]}
                  onPress={() => handleSelectPreset(item)}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name="location-sharp"
                    size={14}
                    color={isSelected ? '#FFFFFF' : colors.green.primary}
                  />
                  <Text
                    style={[
                      styles.presetText,
                      isSelected && styles.presetTextActive,
                    ]}
                  >
                    {item.area}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Confirm Button */}
          <TouchableOpacity
            style={styles.confirmBtn}
            onPress={handleSaveManual}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmBtnText}>Set as Delivery Location</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 36, 29, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.text.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.cream.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.green.light,
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(30, 77, 43, 0.15)',
    marginBottom: 16,
  },
  gpsIconBg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.green.primary,
  },
  gpsSub: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 1,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cream.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    borderWidth: 1,
    borderColor: colors.cream.border,
    marginBottom: 16,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: colors.text.primary,
  },
  presetsHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text.muted,
    textTransform: 'uppercase',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  presetsScroll: {
    gap: 8,
    paddingBottom: 20,
  },
  presetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cream.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.cream.border,
    gap: 6,
  },
  presetPillActive: {
    backgroundColor: colors.green.primary,
    borderColor: colors.green.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  presetTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  confirmBtn: {
    backgroundColor: colors.green.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.green.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
