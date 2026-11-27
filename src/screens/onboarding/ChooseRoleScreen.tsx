import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

interface RoleOptionProps {
  id: 'customer' | 'cook' | 'delivery';
  title: string;
  subtitle: string;
  description: string;
  icon: any;
  tag: string;
  tagVariant?: 'mint' | 'saffron';
  isSelected: boolean;
  onSelect: () => void;
  bullets: string[];
}

const RoleOptionCard: React.FC<RoleOptionProps> = ({
  title,
  subtitle,
  description,
  icon,
  tag,
  tagVariant = 'mint',
  isSelected,
  onSelect,
  bullets,
}) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReduceMotion();

  const handlePressIn = () => {
    triggerHaptic();
    if (!reduceMotion) {
      scale.value = withTiming(0.97, { duration: 120 });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withSpring(1, { damping: 15, stiffness: 350 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.cardWrapper, animatedStyle]}>
      <Pressable
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.roleCard,
          isSelected ? styles.roleCardSelected : styles.roleCardUnselected,
        ]}
      >
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.iconCircle,
              isSelected ? styles.iconCircleSelected : styles.iconCircleUnselected,
            ]}
          >
            <Ionicons
              name={icon}
              size={24}
              color={isSelected ? tokens.deepGreen : tokens.leafGreen}
            />
          </View>
          <Badge label={tag} variant={tagVariant} size="sm" />
          <View
            style={[
              styles.radioCircle,
              isSelected && styles.radioCircleActive,
            ]}
          >
            {isSelected && <View style={styles.radioDot} />}
          </View>
        </View>

        <Text style={styles.roleTitle}>{title}</Text>
        <Text style={styles.roleSubtitle}>{subtitle}</Text>
        <Text style={styles.roleDesc}>{description}</Text>

        <View style={styles.bulletsList}>
          {bullets.map((b, idx) => (
            <View key={idx} style={styles.bulletItem}>
              <Ionicons name="checkmark-circle" size={14} color={tokens.leafGreen} />
              <Text style={styles.bulletText}>{b}</Text>
            </View>
          ))}
        </View>
      </Pressable>
    </Animated.View>
  );
};

export const ChooseRoleScreen: React.FC = () => {
  const { profile, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [selectedRole, setSelectedRole] = useState<'customer' | 'cook' | 'delivery'>('customer');

  const handleProceed = () => {
    triggerHaptic();
    if (selectedRole === 'customer') {
      navigation.navigate('CustomerSignup');
    } else if (selectedRole === 'cook') {
      navigation.navigate('CookSignup');
    } else if (selectedRole === 'delivery') {
      navigation.navigate('DeliverySignup');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.topBar}>
          <View style={styles.brandBadge}>
            <Ionicons name="leaf" size={16} color="#FFFFFF" />
            <Text style={styles.brandTitle}>FoodRelay</Text>
          </View>
          <Button
            title="Sign Out"
            variant="ghost"
            size="sm"
            onPress={signOut}
            icon={<Ionicons name="log-out-outline" size={16} color={tokens.muted} />}
          />
        </View>

        {/* Welcome Heading */}
        <View style={styles.headingSection}>
          <Text style={styles.welcomeGreeting}>
            Welcome, {profile?.phone || 'Foodie'}! 👋
          </Text>
          <Text style={styles.mainTitle}>Choose How You Want to Join</Text>
          <Text style={styles.subtitle}>
            Select your role to complete onboarding. Your role will be permanently locked to your account.
          </Text>
        </View>

        {/* Card 1: Order Healthy Meals */}
        <RoleOptionCard
          id="customer"
          title="Order Healthy Meals"
          subtitle="Customer"
          description="Discover verified neighborhood home kitchens serving fresh daily thalis, millets, and regional recipes made with zero palm oil."
          icon="restaurant-outline"
          tag="HUNGRY & HEALTHY"
          tagVariant="mint"
          isSelected={selectedRole === 'customer'}
          onSelect={() => setSelectedRole('customer')}
          bullets={[
            'Fresh daily dabbas, millets & thalis',
            'Zero palm oil, unadulterated spices',
          ]}
        />

        {/* Card 2: Cook & Earn */}
        <RoleOptionCard
          id="cook"
          title="Cook & Earn"
          subtitle="Home Cook / Kitchen"
          description="Turn your culinary passion into a home business. Cook authentic family recipes with flexible cooking schedules."
          icon="flame-outline"
          tag="HOME CHEF"
          tagVariant="saffron"
          isSelected={selectedRole === 'cook'}
          onSelect={() => setSelectedRole('cook')}
          bullets={[
            'Simple FSSAI verification & onboarding',
            'Weekly earnings of ₹30,000–₹60,000/mo',
          ]}
        />

        {/* Card 3: Deliver & Earn */}
        <RoleOptionCard
          id="delivery"
          title="Deliver & Earn"
          subtitle="Delivery Partner"
          description="Pick up hot dabbas from local kitchens and deliver them to nearby doors. Short 1–3 km neighborhood trips."
          icon="bicycle-outline"
          tag="FLEET PARTNER"
          tagVariant="mint"
          isSelected={selectedRole === 'delivery'}
          onSelect={() => setSelectedRole('delivery')}
          bullets={[
            'Flexible hours with instant trip payouts',
            'Bike, Scooter or Cycle riders (18+ only)',
          ]}
        />

        {/* Bottom CTA */}
        <View style={styles.bottomSection}>
          <Button
            title={`Continue as ${
              selectedRole === 'customer'
                ? 'Customer'
                : selectedRole === 'cook'
                ? 'Home Cook'
                : 'Delivery Partner'
            }`}
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleProceed}
            icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
            iconPosition="right"
          />
        </View>
      </ScrollView>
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
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.leafGreen,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  brandTitle: {
    fontFamily: 'Poppins-Bold',
    color: '#FFFFFF',
    fontSize: 14,
    letterSpacing: -0.3,
  },
  headingSection: {
    marginBottom: spacing.md,
  },
  welcomeGreeting: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.leafGreen,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  mainTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: tokens.text,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
    lineHeight: 18,
  },
  cardWrapper: {
    marginBottom: spacing.sm,
  },
  roleCard: {
    borderRadius: borderRadius.lg, // 20px
    padding: spacing.md,
    borderWidth: 1.5,
    ...shadows.soft,
  },
  roleCardUnselected: {
    backgroundColor: tokens.surface,
    borderColor: tokens.borderSubtle,
  },
  roleCardSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: tokens.leafGreen,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  iconCircleUnselected: {
    backgroundColor: tokens.freshMint,
  },
  iconCircleSelected: {
    backgroundColor: '#BBF7D0',
  },
  radioCircle: {
    marginLeft: 'auto',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: tokens.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: tokens.surface,
  },
  radioCircleActive: {
    borderColor: tokens.leafGreen,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.leafGreen,
  },
  roleTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 17,
    color: tokens.text,
    marginTop: 2,
  },
  roleSubtitle: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    color: tokens.muted,
    marginBottom: 6,
  },
  roleDesc: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  bulletsList: {
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bulletText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.text,
  },
  bottomSection: {
    marginTop: spacing.md,
  },
});
