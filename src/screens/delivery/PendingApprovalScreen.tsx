import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../context/AuthContext';
import { ENABLE_DEMO_MODE } from '../../api/supabase';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic } from '../../utils/animation';

export const PendingApprovalScreen: React.FC = () => {
  const { profile, role, refreshProfile, approvePartner, signOut } = useAuth();
  const [checking, setChecking] = useState(false);

  const isCook = role === 'cook';

  const handleRefresh = async () => {
    triggerHaptic();
    setChecking(true);
    await refreshProfile();
    setChecking(false);

    if (!profile?.is_verified) {
      Alert.alert(
        'Still Under Review',
        isCook
          ? 'Our food safety and FSSAI audit team is currently reviewing your kitchen documentation. Typical approval takes between 1 to 3 hours.'
          : 'Your delivery fleet KYC and vehicle verification is currently in progress. Typical approval takes between 1 to 3 hours.'
      );
    }
  };

  const handleDemoApprove = async () => {
    triggerHaptic();
    await approvePartner();
    Alert.alert(
      'Account Approved!',
      isCook
        ? 'Your home kitchen has been verified! Welcome to FoodRelay Chefs.'
        : 'Your delivery partner account has been verified! Welcome to FoodRelay Fleet.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.topBar}>
          <View style={[styles.brandBadge, isCook ? styles.brandBadgeCook : styles.brandBadgePartner]}>
            <Ionicons
              name={isCook ? 'restaurant' : 'bicycle'}
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.brandTitle}>
              {isCook ? 'FoodRelay Kitchens' : 'FoodRelay Fleet'}
            </Text>
          </View>
          <Button
            title="Sign Out"
            variant="ghost"
            size="sm"
            onPress={signOut}
            icon={<Ionicons name="log-out-outline" size={16} color={tokens.muted} />}
          />
        </View>

        {/* Center Content */}
        <View style={styles.content}>
          <View style={[styles.iconCircle, isCook ? styles.iconCircleCook : styles.iconCirclePartner]}>
            <Ionicons
              name="hourglass-outline"
              size={44}
              color={isCook ? tokens.saffronDark : '#0284C7'}
            />
          </View>

          <Text style={styles.title}>
            {isCook ? 'Kitchen Audit in Progress' : 'Partner Verification in Progress'}
          </Text>

          <Text style={styles.subtitle}>
            Welcome, <Text style={styles.boldText}>{profile?.full_name || (isCook ? 'Home Chef' : 'Delivery Partner')}</Text>!{' '}
            {isCook
              ? 'Your home kitchen registration and FSSAI certificate have been securely received.'
              : `Your registration for vehicle type ${profile?.vehicle || 'Bike'} has been submitted.`}
          </Text>

          {/* Audit Details Card */}
          <Card style={styles.infoCard} padding="md">
            <View style={styles.infoRow}>
              <Ionicons
                name="shield-checkmark"
                size={20}
                color={isCook ? tokens.leafGreen : '#0284C7'}
              />
              <View style={styles.infoCol}>
                <Text style={styles.infoHead}>
                  {isCook ? 'Food Hygiene & FSSAI Check' : 'KYC & Safety Background Check'}
                </Text>
                <Text style={styles.infoDesc}>
                  {isCook
                    ? 'Our safety team verifies kitchen cleanliness photos and cross-checks the 14-digit FSSAI registration.'
                    : 'We verify identity, driving licence, and vehicle documentation for neighborhood safety.'}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Ionicons
                name="time"
                size={20}
                color={isCook ? tokens.leafGreen : '#0284C7'}
              />
              <View style={styles.infoCol}>
                <Text style={styles.infoHead}>Expected Verification Time</Text>
                <Text style={styles.infoDesc}>
                  Typically completed within 1 to 3 hours during daytime working hours.
                </Text>
              </View>
            </View>
          </Card>

          {/* Refresh Button */}
          <Button
            title="Check Approval Status"
            variant="primary"
            size="lg"
            fullWidth
            loading={checking}
            onPress={handleRefresh}
            icon={<Ionicons name="refresh" size={18} color="#FFFFFF" />}
            style={{ marginBottom: spacing.sm }}
          />

          {/* Demo Mode Instant Approval for Developer Testing */}
          {ENABLE_DEMO_MODE && (
            <Button
              title="Instant Demo Approval (Test Mode)"
              variant="secondary"
              size="md"
              fullWidth
              onPress={handleDemoApprove}
              icon={<Ionicons name="flash" size={16} color={tokens.deepGreen} />}
            />
          )}
        </View>

        {/* Footer Note */}
        <View style={styles.footerNote}>
          <Ionicons name="lock-closed-outline" size={14} color={tokens.muted} />
          <Text style={styles.footerNoteText}>
            Your registered role is permanently linked to your phone number for data security.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.warmCream,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  brandBadgeCook: {
    backgroundColor: tokens.saffron,
  },
  brandBadgePartner: {
    backgroundColor: '#0284C7',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    letterSpacing: -0.3,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  iconCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconCircleCook: {
    backgroundColor: tokens.saffronLight,
  },
  iconCirclePartner: {
    backgroundColor: '#E0F2FE',
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: tokens.text,
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  boldText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.text,
  },
  infoCard: {
    width: '100%',
    marginBottom: spacing.lg,
    gap: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoCol: {
    flex: 1,
  },
  infoHead: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.text,
    marginBottom: 2,
  },
  infoDesc: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    lineHeight: 17,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
  },
  footerNoteText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    textAlign: 'center',
  },
});
