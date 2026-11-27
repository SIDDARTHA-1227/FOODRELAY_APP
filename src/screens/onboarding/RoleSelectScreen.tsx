import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { UserRole, VehicleType } from '../../types';
import { Ionicons } from '@expo/vector-icons';

export const RoleSelectScreen: React.FC = () => {
  const { profile, selectRole, signOut } = useAuth();
  const [selected, setSelected] = useState<UserRole>('customer');
  const [loading, setLoading] = useState(false);

  // Delivery Partner specific inputs
  const [partnerName, setPartnerName] = useState(profile?.full_name !== 'Foodie' ? profile?.full_name || '' : '');
  const [vehicle, setVehicle] = useState<VehicleType>('Bike');

  const handleContinue = async () => {
    if (selected === 'delivery_partner' && !partnerName.trim()) {
      Alert.alert('Name Required', 'Please enter your full name for your delivery partner ID.');
      return;
    }

    setLoading(true);
    await selectRole(selected, {
      full_name: partnerName.trim(),
      vehicle: vehicle,
    });
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar with sign out */}
        <View style={styles.topBar}>
          <View style={styles.brandBadge}>
            <Ionicons name="leaf" size={16} color="#FFFFFF" />
            <Text style={styles.brandTitle}>FoodRelay</Text>
          </View>
          <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
            <Ionicons name="log-out-outline" size={16} color={colors.text.secondary} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* Heading */}
        <View style={styles.headingSection}>
          <Text style={styles.welcomeText}>
            Welcome, {profile?.phone || 'Foodie'}! 👋
          </Text>
          <Text style={styles.mainTitle}>Choose How to Use FoodRelay</Text>
          <Text style={styles.subtitle}>
            Select your primary role. You can always switch or add profiles later.
          </Text>
        </View>

        {/* Option 1: Customer */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selected === 'customer' && styles.selectedCustomerCard,
          ]}
          onPress={() => setSelected('customer')}
          activeOpacity={0.88}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, styles.customerIconBox]}>
              <Ionicons name="fast-food" size={24} color={colors.green.primary} />
            </View>
            <View style={styles.tagCustomer}>
              <Text style={styles.tagTextCustomer}>HUNGRY & HEALTHY</Text>
            </View>
            <View
              style={[
                styles.radioCircle,
                selected === 'customer' && styles.radioCircleActiveCustomer,
              ]}
            >
              {selected === 'customer' && <View style={styles.radioDotCustomer} />}
            </View>
          </View>

          <Text style={styles.cardTitle}>I want to Order Healthy Food</Text>
          <Text style={styles.cardDesc}>
            Discover verified home cooks in your neighborhood cooking wholesome thalis with 0 palm oil.
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color={colors.green.primary} />
              <Text style={styles.bulletText}>Fresh daily dabbas, millets & thalis</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color={colors.green.primary} />
              <Text style={styles.bulletText}>Zero palm oil, unadulterated spices</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Option 2: Home Cook */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selected === 'cook' && styles.selectedCookCard,
          ]}
          onPress={() => setSelected('cook')}
          activeOpacity={0.88}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, styles.cookIconBox]}>
              <Ionicons name="flame" size={24} color={colors.terracotta.primary} />
            </View>
            <View style={styles.tagCook}>
              <Text style={styles.tagTextCook}>HOME CHEF / KITCHEN</Text>
            </View>
            <View
              style={[
                styles.radioCircle,
                selected === 'cook' && styles.radioCircleActiveCook,
              ]}
            >
              {selected === 'cook' && <View style={styles.radioDotCook} />}
            </View>
          </View>

          <Text style={styles.cardTitle}>I want to Cook & Earn</Text>
          <Text style={styles.cardDesc}>
            Share your home culinary recipes and sell fresh meals to neighbors from your kitchen.
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color={colors.terracotta.primary} />
              <Text style={styles.bulletText}>Flexible cooking schedule on your terms</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color={colors.terracotta.primary} />
              <Text style={styles.bulletText}>Direct weekly earnings (₹30,000–₹60,000/mo)</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Option 3: Delivery Partner ("Deliver & Earn") */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selected === 'delivery_partner' && styles.selectedPartnerCard,
          ]}
          onPress={() => setSelected('delivery_partner')}
          activeOpacity={0.88}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, styles.partnerIconBox]}>
              <Ionicons name="bicycle" size={26} color="#0284C7" />
            </View>
            <View style={styles.tagPartner}>
              <Text style={styles.tagTextPartner}>DELIVER & EARN</Text>
            </View>
            <View
              style={[
                styles.radioCircle,
                selected === 'delivery_partner' && styles.radioCircleActivePartner,
              ]}
            >
              {selected === 'delivery_partner' && <View style={styles.radioDotPartner} />}
            </View>
          </View>

          <Text style={styles.cardTitle}>Deliver & Earn</Text>
          <Text style={styles.cardDesc}>
            Deliver hot home meals from neighborhood home kitchens to nearby doors. Fast local trips!
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color="#0284C7" />
              <Text style={styles.bulletText}>Earn ₹25–₹40 per short neighborhood trip</Text>
            </View>
            <View style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={15} color="#0284C7" />
              <Text style={styles.bulletText}>Live map GPS routing & instant payouts</Text>
            </View>
          </View>

          {/* Delivery Partner Details Form when Selected */}
          {selected === 'delivery_partner' && (
            <View style={styles.partnerForm}>
              <Text style={styles.partnerFormTitle}>Partner Registration Details</Text>

              {/* Full Name */}
              <Text style={styles.fieldLabel}>Your Full Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Ramesh Kumar"
                placeholderTextColor={colors.text.muted}
                value={partnerName}
                onChangeText={setPartnerName}
              />

              {/* Vehicle Type Choice */}
              <Text style={styles.fieldLabel}>Vehicle Type *</Text>
              <View style={styles.vehicleRow}>
                {(['Bike', 'Scooter', 'Cycle'] as VehicleType[]).map((v) => {
                  const isVSelected = vehicle === v;
                  return (
                    <TouchableOpacity
                      key={v}
                      style={[
                        styles.vehiclePill,
                        isVSelected && styles.vehiclePillActive,
                      ]}
                      onPress={() => setVehicle(v)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={v === 'Cycle' ? 'bicycle' : 'speedometer-outline'}
                        size={16}
                        color={isVSelected ? '#FFFFFF' : colors.text.primary}
                      />
                      <Text
                        style={[
                          styles.vehicleText,
                          isVSelected && styles.vehicleTextActive,
                        ]}
                      >
                        {v}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Bottom CTA Button */}
        <View style={styles.bottomSection}>
          <TouchableOpacity
            style={[
              styles.continueBtn,
              selected === 'cook'
                ? styles.continueBtnCook
                : selected === 'delivery_partner'
                ? styles.continueBtnPartner
                : styles.continueBtnCustomer,
            ]}
            onPress={handleContinue}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.continueBtnText}>
                  Continue as{' '}
                  {selected === 'customer'
                    ? 'Customer'
                    : selected === 'cook'
                    ? 'Home Chef'
                    : 'Delivery Partner'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cream.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.green.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 6,
  },
  signOutText: {
    fontSize: 12,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  headingSection: {
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.green.primary,
    marginBottom: 2,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text.primary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 4,
    lineHeight: 18,
  },
  roleCard: {
    backgroundColor: colors.cream.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 2,
    borderColor: colors.cream.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  selectedCustomerCard: {
    borderColor: colors.green.primary,
    backgroundColor: '#F7FCF8',
  },
  selectedCookCard: {
    borderColor: colors.terracotta.primary,
    backgroundColor: '#FFFBF7',
  },
  selectedPartnerCard: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerIconBox: {
    backgroundColor: colors.green.light,
  },
  cookIconBox: {
    backgroundColor: colors.terracotta.light,
  },
  partnerIconBox: {
    backgroundColor: '#E0F2FE',
  },
  tagCustomer: {
    backgroundColor: colors.green.light,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagTextCustomer: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.green.primary,
    letterSpacing: 0.5,
  },
  tagCook: {
    backgroundColor: colors.terracotta.light,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagTextCook: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.terracotta.primary,
    letterSpacing: 0.5,
  },
  tagPartner: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagTextPartner: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0284C7',
    letterSpacing: 0.5,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.cream.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActiveCustomer: {
    borderColor: colors.green.primary,
  },
  radioDotCustomer: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.green.primary,
  },
  radioCircleActiveCook: {
    borderColor: colors.terracotta.primary,
  },
  radioDotCook: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.terracotta.primary,
  },
  radioCircleActivePartner: {
    borderColor: '#0284C7',
  },
  radioDotPartner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 17,
    marginBottom: 10,
  },
  bulletList: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.cream.border,
    paddingTop: 10,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bulletText: {
    fontSize: 12,
    color: colors.text.primary,
    fontWeight: '500',
  },
  partnerForm: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.cream.border,
  },
  partnerFormTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0369A1',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.text.primary,
    marginBottom: 12,
  },
  vehicleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  vehiclePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    gap: 6,
  },
  vehiclePillActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  vehicleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text.primary,
  },
  vehicleTextActive: {
    color: '#FFFFFF',
  },
  bottomSection: {
    marginTop: 10,
  },
  continueBtn: {
    borderRadius: 14,
    height: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  continueBtnCustomer: {
    backgroundColor: colors.green.primary,
  },
  continueBtnCook: {
    backgroundColor: colors.terracotta.primary,
  },
  continueBtnPartner: {
    backgroundColor: '#0284C7',
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
