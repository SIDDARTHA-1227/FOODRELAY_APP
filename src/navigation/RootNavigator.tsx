import React from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { tokens } from '../theme/colors';
import { WelcomeAuthScreen } from '../screens/auth/WelcomeAuthScreen';
import { ChooseRoleScreen } from '../screens/onboarding/ChooseRoleScreen';
import { CustomerSignupScreen } from '../screens/onboarding/CustomerSignupScreen';
import { CookSignupScreen } from '../screens/onboarding/CookSignupScreen';
import { DeliverySignupScreen } from '../screens/onboarding/DeliverySignupScreen';
import { CustomerTabsNavigator } from './CustomerTabsNavigator';
import { MealDetailScreen } from '../screens/customer/MealDetailScreen';
import { CheckoutScreen } from '../screens/customer/CheckoutScreen';
import { OrderConfirmationScreen } from '../screens/customer/OrderConfirmationScreen';
import { CustomerTrackingScreen } from '../screens/customer/CustomerTrackingScreen';
import { CookHomeScreen } from '../screens/cook/CookHomeScreen';
import { DeliveryHomeScreen } from '../screens/delivery/DeliveryHomeScreen';
import { ActiveDeliveryScreen } from '../screens/delivery/ActiveDeliveryScreen';
import { PendingApprovalScreen } from '../screens/delivery/PendingApprovalScreen';
import { Ionicons } from '@expo/vector-icons';
import { shadows } from '../theme/spacing';

const Stack = createNativeStackNavigator();

export const RootNavigator: React.FC = () => {
  const { profile, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingEmblem}>
          <Ionicons name="leaf" size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.loadingBrand}>
          Food<Text style={styles.brandAccent}>Relay</Text>
        </Text>
        <ActivityIndicator size="small" color={tokens.leafGreen} style={styles.spinner} />
      </View>
    );
  }

  const isDelivery = role === 'delivery' || role === 'delivery_partner';

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tokens.warmCream },
          animation: 'fade',
        }}
      >
        {!profile ? (
          // 1. Not Authenticated: Single entry welcome with phone number & OTP
          <Stack.Screen name="WelcomeAuth" component={WelcomeAuthScreen} />
        ) : !role ? (
          // 2. Authenticated, but no role selected yet: Role Selection & Multi-Step Signup
          <>
            <Stack.Screen name="ChooseRole" component={ChooseRoleScreen} />
            <Stack.Screen
              name="CustomerSignup"
              component={CustomerSignupScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="CookSignup"
              component={CookSignupScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="DeliverySignup"
              component={DeliverySignupScreen}
              options={{ animation: 'slide_from_right' }}
            />
          </>
        ) : role === 'cook' ? (
          // 3. Home Cook Flow: Pending approval if unverified, otherwise Kitchen Dashboard
          !profile.is_verified ? (
            <Stack.Screen name="PendingApproval" component={PendingApprovalScreen} />
          ) : (
            <Stack.Screen name="CookHome" component={CookHomeScreen} />
          )
        ) : isDelivery ? (
          // 4. Delivery Partner Flow: Pending approval if unverified, otherwise Fleet Home & Tracking
          !profile.is_verified ? (
            <Stack.Screen name="PendingApproval" component={PendingApprovalScreen} />
          ) : (
            <>
              <Stack.Screen name="DeliveryHome" component={DeliveryHomeScreen} />
              <Stack.Screen
                name="ActiveDelivery"
                component={ActiveDeliveryScreen}
                options={{ animation: 'slide_from_right' }}
              />
            </>
          )
        ) : (
          // 5. Customer Flow: Bottom Tabs & Order Screens
          <>
            <Stack.Screen name="CustomerTabs" component={CustomerTabsNavigator} />
            <Stack.Screen
              name="MealDetail"
              component={MealDetailScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="Checkout"
              component={CheckoutScreen}
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="OrderConfirmation"
              component={OrderConfirmationScreen}
              options={{ animation: 'fade', gestureEnabled: false }}
            />
            <Stack.Screen
              name="CustomerTracking"
              component={CustomerTrackingScreen}
              options={{ animation: 'slide_from_right' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: tokens.warmCream,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingEmblem: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: tokens.deepGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.card,
  },
  loadingBrand: {
    fontFamily: 'Poppins-Bold',
    fontSize: 24,
    color: tokens.deepGreen,
  },
  brandAccent: {
    color: tokens.saffron,
  },
  spinner: {
    marginTop: 16,
  },
});
