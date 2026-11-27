import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { useCart } from '../../context/CartContext';
import { useOrders } from '../../context/OrderContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic } from '../../utils/animation';

export const CheckoutScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { profile } = useAuth();
  const { formattedAddress } = useLocation();
  const { items, cookId, cookName, itemTotal, deliveryFee, grandTotal, clearCart } = useCart();
  const { placeOrder } = useOrders();

  const [address, setAddress] = useState(
    formattedAddress || profile?.delivery_address || 'Flat 402, Green View Apts, 12th Main, HAL 2nd Stage, Indiranagar, Bengaluru - 560038'
  );
  const [cookingInstructions, setCookingInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      Alert.alert('Delivery Address Required', 'Please enter your complete delivery address.');
      return;
    }

    if (items.length === 0 || !cookId) {
      Alert.alert('Cart is empty', 'Please add meals to your cart before placing an order.');
      return;
    }

    triggerHaptic();
    setIsSubmitting(true);
    try {
      const orderPayloadItems = items.map((i) => ({
        mealId: i.meal.id,
        name: i.meal.name,
        price: i.meal.price,
        quantity: i.quantity,
      }));

      const res = await placeOrder({
        cookId: cookId,
        cookName: cookName || 'Verified Home Cook',
        items: orderPayloadItems,
        deliveryAddress: address.trim(),
        paymentMethod: paymentMethod === 'cod' ? 'Cash on Delivery' : 'Pay via UPI',
        subtotal: itemTotal,
        deliveryFee: deliveryFee,
        total: grandTotal,
      });

      if (res.success && res.orderId) {
        await clearCart();
        navigation.replace('OrderConfirmation', {
          orderId: res.orderId,
          cookName: cookName || 'Verified Home Cook',
          total: grandTotal,
          address: address.trim(),
        });
      } else {
        Alert.alert('Order Failed', res.error || 'Failed to place order. Please try again.');
      }
    } catch (err: any) {
      Alert.alert('Order Placement Error', err?.message || 'Something went wrong. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={tokens.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Review & Checkout</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Delivery Address Card */}
        <Card style={styles.card} padding="md">
          <View style={styles.cardHeaderRow}>
            <Ionicons name="location" size={18} color={tokens.leafGreen} />
            <Text style={styles.cardTitle}>Delivery Address</Text>
          </View>
          <Text style={styles.cardSub}>
            Please verify where you want your fresh meal delivered:
          </Text>

          <TextInput
            style={styles.addressInput}
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={3}
            placeholder="House/Flat No., Building name, Street, Area..."
            placeholderTextColor={tokens.muted}
          />
        </Card>

        {/* 2. Cook Notes */}
        <Card style={styles.card} padding="md">
          <View style={styles.cardHeaderRow}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={tokens.leafGreen} />
            <Text style={styles.cardTitle}>Kitchen & Cooking Notes</Text>
          </View>
          <TextInput
            style={styles.notesInput}
            value={cookingInstructions}
            onChangeText={setCookingInstructions}
            placeholder="e.g. Please make it mildly spiced, leave at door..."
            placeholderTextColor={tokens.muted}
          />
        </Card>

        {/* 3. Payment Method */}
        <Card style={styles.card} padding="md">
          <View style={styles.cardHeaderRow}>
            <Ionicons name="wallet-outline" size={18} color={tokens.leafGreen} />
            <Text style={styles.cardTitle}>Payment Option</Text>
          </View>

          {/* Cash on Delivery (Primary) */}
          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentMethod === 'cod' && styles.paymentOptionActive,
            ]}
            onPress={() => {
              triggerHaptic();
              setPaymentMethod('cod');
            }}
            activeOpacity={0.8}
          >
            <View style={styles.radioCircle}>
              {paymentMethod === 'cod' && <View style={styles.radioInner} />}
            </View>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentTitle}>Cash on Delivery (COD)</Text>
              <Text style={styles.paymentSub}>Pay safely in cash or UPI when your meal arrives</Text>
            </View>
            <Ionicons name="cash-outline" size={20} color={tokens.deepGreen} />
          </TouchableOpacity>

          {/* Pay on Delivery via UPI */}
          <TouchableOpacity
            style={[
              styles.paymentOption,
              paymentMethod === 'upi' && styles.paymentOptionActive,
            ]}
            onPress={() => {
              triggerHaptic();
              setPaymentMethod('upi');
            }}
            activeOpacity={0.8}
          >
            <View style={styles.radioCircle}>
              {paymentMethod === 'upi' && <View style={styles.radioInner} />}
            </View>
            <View style={styles.paymentInfo}>
              <View style={styles.upiRow}>
                <Text style={styles.paymentTitle}>UPI on Delivery</Text>
                <Badge label="Instant" variant="saffron" size="sm" />
              </View>
              <Text style={styles.paymentSub}>Scan QR code with GPay, PhonePe, or Paytm upon delivery</Text>
            </View>
            <Ionicons name="qr-code-outline" size={20} color={tokens.deepGreen} />
          </TouchableOpacity>
        </Card>

        {/* 4. Final Bill Preview */}
        <Card style={styles.card} padding="md">
          <Text style={styles.cardTitle}>Final Bill</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Cooking by {cookName}</Text>
            <Text style={styles.billValue}>₹{itemTotal}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery Fee</Text>
            <Text style={styles.billValue}>₹{deliveryFee}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Taxes & Food Packaging</Text>
            <Text style={styles.billValue}>₹{Math.round(itemTotal * 0.05)}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.grandRow}>
            <Text style={styles.grandText}>Total Payable</Text>
            <Text style={styles.grandPrice}>₹{grandTotal}</Text>
          </View>
        </Card>
      </ScrollView>

      {/* Floating Place Order CTA */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomPrice}>₹{grandTotal}</Text>
          <Text style={styles.bottomSubtitle}>
            {paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI on Delivery'}
          </Text>
        </View>

        <Button
          title="Place Order"
          variant="primary"
          size="md"
          loading={isSubmitting}
          onPress={handlePlaceOrder}
          icon={<Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />}
          iconPosition="right"
          style={{ flex: 1, marginLeft: spacing.md }}
        />
      </View>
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
    borderBottomColor: tokens.borderSubtle,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.soft,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: tokens.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: tokens.text,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 120,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: tokens.text,
  },
  cardSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    marginBottom: 10,
  },
  addressInput: {
    backgroundColor: tokens.surfaceSubtle,
    borderWidth: 1,
    borderColor: tokens.border,
    borderRadius: borderRadius.sm,
    padding: 12,
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.text,
    textAlignVertical: 'top',
    minHeight: 70,
  },
  notesInput: {
    backgroundColor: tokens.surfaceSubtle,
    borderWidth: 1,
    borderColor: tokens.border,
    borderRadius: borderRadius.sm,
    padding: 12,
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.text,
    marginTop: 6,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: tokens.borderSubtle,
    backgroundColor: tokens.surfaceSubtle,
    marginTop: 8,
  },
  paymentOptionActive: {
    borderColor: tokens.leafGreen,
    backgroundColor: '#F0FDF4',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: tokens.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: '#FFFFFF',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.leafGreen,
  },
  paymentInfo: {
    flex: 1,
  },
  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: tokens.text,
  },
  paymentSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    marginTop: 2,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  billLabel: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.muted,
  },
  billValue: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: tokens.text,
  },
  divider: {
    height: 1,
    backgroundColor: tokens.borderSubtle,
    marginVertical: 10,
  },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: tokens.text,
  },
  grandPrice: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: tokens.surface,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: tokens.borderSubtle,
    ...shadows.card,
  },
  bottomPrice: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
  },
  bottomSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
  },
});
