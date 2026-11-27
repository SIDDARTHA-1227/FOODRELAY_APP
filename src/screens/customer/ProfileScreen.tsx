import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { triggerHaptic } from '../../utils/animation';

const PREFERENCE_OPTIONS = [
  'Pure Veg',
  'High Protein',
  'Low Oil',
  'Diabetic Friendly',
  'Millet Specials',
  'Satvik / No Onion-Garlic',
];

export const ProfileScreen: React.FC = () => {
  const { profile, selectRole, signOut } = useAuth();
  const { areaName, city, formattedAddress, openManualModal } = useLocation();

  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([
    'Pure Veg',
    'Low Oil',
  ]);

  const togglePreference = (pref: string) => {
    triggerHaptic();
    if (selectedPreferences.includes(pref)) {
      setSelectedPreferences(selectedPreferences.filter((p) => p !== pref));
    } else {
      setSelectedPreferences([...selectedPreferences, pref]);
    }
  };

  const handleSwitchToCook = async () => {
    triggerHaptic();
    Alert.alert(
      'Switch to Cook Dashboard',
      'You are switching to Home Cook Mode. You will be able to add/edit meals and manage incoming orders from neighbors.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch to Cook',
          onPress: async () => {
            await selectRole('cook');
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    triggerHaptic();
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* User Card */}
        <Card style={styles.userCard} padding="md">
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.full_name?.charAt(0) || 'A'}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{profile?.full_name || 'Aarav Sharma'}</Text>
            <Text style={styles.userPhone}>{profile?.phone || '+91 98765 43210'}</Text>
            <Badge
              label={profile?.city || 'Bengaluru'}
              variant="mint"
              icon="location-outline"
              size="sm"
            />
          </View>
        </Card>

        {/* Cook Mode Switch Banner */}
        <Card
          style={styles.cookBanner}
          padding="md"
          variant="mint"
          onPress={handleSwitchToCook}
        >
          <View style={styles.cookIconCircle}>
            <Ionicons name="restaurant" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.cookBannerInfo}>
            <View style={styles.cookTagRow}>
              <Text style={styles.cookBannerTitle}>Cook Dashboard</Text>
              <Badge label="Chef View" variant="saffron" size="sm" />
            </View>
            <Text style={styles.cookBannerSub}>
              Switch mode to post daily meals, edit pricing & accept orders.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={tokens.leafGreen} />
        </Card>

        {/* Dietary Preferences Card */}
        <Card style={styles.sectionCard} padding="md">
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="nutrition" size={18} color={tokens.leafGreen} />
            <Text style={styles.sectionTitle}>Dietary Preferences</Text>
          </View>
          <Text style={styles.prefSubtitle}>
            Tailor recommendations for home dabbas and bowls:
          </Text>
          <View style={styles.preferencesRow}>
            {PREFERENCE_OPTIONS.map((pref) => {
              const isSelected = selectedPreferences.includes(pref);
              return (
                <Chip
                  key={pref}
                  label={pref}
                  selected={isSelected}
                  onPress={() => togglePreference(pref)}
                />
              );
            })}
          </View>
        </Card>

        {/* Delivery Address Card */}
        <Card style={styles.sectionCard} padding="md">
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="location" size={18} color={tokens.leafGreen} />
            <Text style={styles.sectionTitle}>Default Delivery Address</Text>
          </View>
          <Text style={styles.addressText}>
            {formattedAddress || `${areaName || 'Indiranagar'}, ${city || 'Bengaluru'}`}
          </Text>
          <TouchableOpacity
            style={styles.changeAddressBtn}
            onPress={() => {
              triggerHaptic();
              openManualModal();
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="locate" size={14} color={tokens.leafGreen} />
            <Text style={styles.changeAddressText}>Change Delivery Location</Text>
          </TouchableOpacity>
        </Card>

        {/* FoodRelay Healthy Kitchen Promise */}
        <Card style={styles.sectionCard} padding="md">
          <Text style={styles.sectionTitle}>The FoodRelay Promise</Text>
          <View style={styles.promiseList}>
            <View style={styles.promiseRow}>
              <Ionicons name="shield-checkmark" size={18} color={tokens.leafGreen} />
              <View style={styles.promiseCol}>
                <Text style={styles.promiseHead}>100% Home Kitchens Only</Text>
                <Text style={styles.promiseSub}>
                  No commercial cloud kitchens or restaurants. Prepared in verified family homes.
                </Text>
              </View>
            </View>

            <View style={styles.promiseRow}>
              <Ionicons name="leaf" size={18} color={tokens.leafGreen} />
              <View style={styles.promiseCol}>
                <Text style={styles.promiseHead}>0 Palm Oil & Zero Preservatives</Text>
                <Text style={styles.promiseSub}>
                  Cooked using authentic cold-pressed oils, pure ghee, and unadulterated spices.
                </Text>
              </View>
            </View>

            <View style={styles.promiseRow}>
              <Ionicons name="checkmark-circle" size={18} color={tokens.leafGreen} />
              <View style={styles.promiseCol}>
                <Text style={styles.promiseHead}>FSSAI & Hygiene Audited</Text>
                <Text style={styles.promiseSub}>
                  Every home chef undergoes kitchen audits and food safety registration.
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* App Version & Logout */}
        <View style={styles.logoutSection}>
          <Button
            title="Log Out"
            variant="ghost"
            size="md"
            fullWidth
            onPress={handleSignOut}
            icon="log-out-outline"
            textStyle={{ color: tokens.error }}
            style={{ minHeight: 48 }}
          />

          <Text style={styles.versionText}>FoodRelay v1.0.0 • Made with ❤️ for Ghar ka Khana</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.warmCream,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 42,
    paddingHorizontal: spacing.md,
    paddingBottom: 14,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    ...shadows.soft,
  },
  headerTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    color: tokens.text,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 100,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: tokens.leafGreen,
  },
  avatarText: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    color: tokens.deepGreen,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: tokens.text,
  },
  userPhone: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.muted,
  },
  cookBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    gap: 12,
  },
  cookIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.deepGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cookBannerInfo: {
    flex: 1,
  },
  cookTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  cookBannerTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.deepGreen,
  },
  cookBannerSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.textSecondary,
    lineHeight: 15,
  },
  sectionCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  prefSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginBottom: spacing.sm,
  },
  preferencesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  addressText: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.textSecondary,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 10,
  },
  changeAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: tokens.freshMint,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
    minHeight: 44,
  },
  changeAddressText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  promiseList: {
    marginTop: 10,
    gap: 12,
  },
  promiseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  promiseCol: {
    flex: 1,
  },
  promiseHead: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
  },
  promiseSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    lineHeight: 15,
    marginTop: 1,
  },
  logoutSection: {
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  versionText: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 12,
  },
});
