import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { colors } from '../theme/colors';
import { useLocation } from '../context/LocationContext';
import { Ionicons } from '@expo/vector-icons';

export const LocationPermissionModal: React.FC = () => {
  const {
    isExplanationModalVisible,
    closeExplanationModal,
    detectLocation,
    openManualModal,
    isLoading,
  } = useLocation();

  if (!isExplanationModalVisible) return null;

  const handleAllow = async () => {
    await detectLocation();
  };

  const handleManual = () => {
    closeExplanationModal();
    openManualModal();
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={isExplanationModalVisible}
      onRequestClose={closeExplanationModal}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Emblem */}
          <View style={styles.iconCircle}>
            <Ionicons name="location" size={36} color={colors.green.primary} />
            <View style={styles.leafBadge}>
              <Ionicons name="leaf" size={14} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.title}>Find Cooks in Your Neighborhood</Text>

          <Text style={styles.subtitle}>
            FoodRelay meals are cooked fresh in genuine home kitchens, not central warehouses.
            We use your location to find verified home chefs cooking within your immediate delivery radius.
          </Text>

          {/* Perks */}
          <View style={styles.perksContainer}>
            <View style={styles.perkRow}>
              <View style={styles.perkCheck}>
                <Ionicons name="checkmark" size={14} color={colors.green.primary} />
              </View>
              <Text style={styles.perkText}>Discover home cooks within 1–4 km</Text>
            </View>

            <View style={styles.perkRow}>
              <View style={styles.perkCheck}>
                <Ionicons name="checkmark" size={14} color={colors.green.primary} />
              </View>
              <Text style={styles.perkText}>Accurate prep & hot delivery estimates</Text>
            </View>

            <View style={styles.perkRow}>
              <View style={styles.perkCheck}>
                <Ionicons name="checkmark" size={14} color={colors.green.primary} />
              </View>
              <Text style={styles.perkText}>Single-kitchen pickup verification</Text>
            </View>
          </View>

          {/* Actions */}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleAllow}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="navigate" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Enable Location Access</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleManual}
            disabled={isLoading}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryBtnText}>Enter Delivery Address Manually</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 36, 29, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 10,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.green.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
    borderWidth: 1.5,
    borderColor: 'rgba(30, 77, 43, 0.2)',
  },
  leafBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.green.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  perksContainer: {
    width: '100%',
    backgroundColor: colors.cream.background,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.cream.border,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  perkCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.green.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  perkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.green.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginBottom: 10,
    shadowColor: colors.green.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    paddingVertical: 8,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.secondary,
  },
});
