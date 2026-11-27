import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform, StatusBar } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../theme/colors';
import { borderRadius, shadows, spacing } from '../theme/spacing';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showRoleBadge?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, showRoleBadge = true }) => {
  const { profile, role, selectRole, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Brand & Location */}
        <View style={styles.left}>
          <View style={styles.logoRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="leaf" size={15} color="#FFFFFF" />
            </View>
            <Text style={styles.brandName}>
              Food<Text style={styles.brandAccent}>Relay</Text>
            </Text>
          </View>

          {profile?.city && (
            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={12} color={tokens.leafGreen} />
              <Text style={styles.locationText}>{profile.city}</Text>
            </View>
          )}
        </View>

        {/* Role Switcher & Logout */}
        <View style={styles.right}>
          {showRoleBadge && role && (
            <View
              style={[
                styles.rolePill,
                role === 'cook' ? styles.cookPill : styles.customerPill,
              ]}
            >
              <Ionicons
                name={role === 'cook' ? 'restaurant-outline' : 'person-outline'}
                size={12}
                color={role === 'cook' ? tokens.saffronDark : tokens.deepGreen}
              />
              <Text
                style={[
                  styles.roleText,
                  role === 'cook' ? styles.cookRoleText : styles.customerRoleText,
                ]}
              >
                {role === 'cook' ? 'Chef' : 'Foodie'}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={signOut}
            accessibilityLabel="Log out"
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={18} color={tokens.muted} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: tokens.surface,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    borderBottomWidth: 1,
    borderBottomColor: tokens.borderSubtle,
    ...shadows.soft,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  left: {
    flexDirection: 'column',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoBadge: {
    backgroundColor: tokens.deepGreen,
    width: 26,
    height: 26,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
    letterSpacing: -0.4,
  },
  brandAccent: {
    color: tokens.saffron,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  locationText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: tokens.muted,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  customerPill: {
    backgroundColor: tokens.freshMint,
    borderColor: '#BBF7D0',
  },
  cookPill: {
    backgroundColor: tokens.saffronLight,
    borderColor: '#FED7AA',
  },
  roleText: {
    fontSize: 12,
  },
  customerRoleText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.deepGreen,
  },
  cookRoleText: {
    fontFamily: 'Poppins-Bold',
    color: tokens.saffronDark,
  },
  logoutBtn: {
    padding: 6,
    borderRadius: borderRadius.sm,
    backgroundColor: tokens.surfaceSubtle,
  },
});
