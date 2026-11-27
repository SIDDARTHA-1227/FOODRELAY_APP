import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';
import { useCart } from '../context/CartContext';
import { Ionicons } from '@expo/vector-icons';

export const CookConflictModal: React.FC = () => {
  const {
    pendingConflictMeal,
    cookName,
    clearPendingConflict,
    confirmReplaceAndAdd,
  } = useCart();

  if (!pendingConflictMeal) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={!!pendingConflictMeal}
      onRequestClose={clearPendingConflict}
    >
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <View style={styles.iconCircle}>
            <Ionicons name="restaurant" size={32} color={colors.terracotta.primary} />
          </View>

          <Text style={styles.title}>Different Home Kitchen</Text>

          <Text style={styles.message}>
            Your cart currently has fresh meals from <Text style={styles.highlight}>{cookName || 'another home cook'}</Text>.
            {'\n\n'}
            Each home meal is cooked fresh to order. Would you like to clear your current cart and start a new order with <Text style={styles.highlight}>{pendingConflictMeal.cook_name}</Text>?
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={clearPendingConflict}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelText}>Keep Cart</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={confirmReplaceAndAdd}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmText}>Clear & Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 36, 29, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialog: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.terracotta.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text.primary,
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  highlight: {
    fontWeight: '700',
    color: colors.green.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.cream.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream.card,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text.secondary,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.green.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.green.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
