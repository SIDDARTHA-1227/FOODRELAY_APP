import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { EmptyState } from '../../components/EmptyState';
import { CookConflictModal } from '../../components/CookConflictModal';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic } from '../../utils/animation';

export const CartScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { formattedAddress } = useLocation();
  const {
    items,
    cookName,
    itemTotal,
    deliveryFee,
    taxes,
    grandTotal,
    totalCount,
    updateQuantity,
    clearCart,
  } = useCart();

  const handleClear = () => {
    triggerHaptic();
    Alert.alert(
      'Clear Cart',
      'Are you sure you want to remove all meals from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: clearCart },
      ]
    );
  };

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Fresh Cart</Text>
        </View>
        <EmptyState
          icon="cart-outline"
          title="Your cart is empty"
          subtitle="Support neighborhood verified home cooks by ordering fresh, healthy meals prepared with zero preservatives."
          actionLabel="Explore Home Cooks"
          onAction={() => navigation.navigate('Home')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Fresh Cart</Text>
          <Text style={styles.headerSubtitle}>
            {totalCount} {totalCount === 1 ? 'item' : 'items'} in order
          </Text>
        </View>

        <TouchableOpacity onPress={handleClear} style={styles.clearBtn} activeOpacity={0.7}>
          <Ionicons name="trash-outline" size={16} color={tokens.error} />
          <Text style={styles.clearText}>Clear</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Verified Cook Banner */}
        <Card style={styles.cookBanner} padding="md" variant="mint">
          <View style={styles.cookAvatar}>
            <Ionicons name="restaurant" size={20} color={tokens.deepGreen} />
          </View>
          <View style={styles.cookInfo}>
            <View style={styles.cookTitleRow}>
              <Text style={styles.cookTitle}>{cookName}</Text>
              <Badge label="Verified Cook" variant="mint" size="sm" />
            </View>
            <Text style={styles.cookNote}>
              Single kitchen order • Freshly prepared on order
            </Text>
          </View>
        </Card>

        {/* Cart Items List */}
        <Card style={styles.itemsCard} padding="md">
          <Text style={styles.cardHeader}>Order Items</Text>

          {items.map(({ meal, quantity }) => (
            <View key={meal.id} style={styles.itemRow}>
              <Image source={{ uri: meal.image_url }} style={styles.itemImage} />

              <View style={styles.itemDetails}>
                <View style={styles.itemNameRow}>
                  <Badge variant={meal.is_veg ? 'veg' : 'nonVeg'} />
                  <Text style={styles.itemName} numberOfLines={1}>
                    {meal.name}
                  </Text>
                </View>

                <Text style={styles.itemPrice}>
                  ₹{meal.price} × {quantity} = <Text style={styles.itemTotalSub}>₹{meal.price * quantity}</Text>
                </Text>
                <Text style={styles.itemCalories}>🔥 {meal.calories} kcal</Text>
              </View>

              {/* Stepper & Remove */}
              <View style={styles.actionCol}>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => {
                      triggerHaptic();
                      updateQuantity(meal.id, quantity - 1);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="remove" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                  <Text style={styles.stepQuantity}>{quantity}</Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => {
                      triggerHaptic();
                      updateQuantity(meal.id, quantity + 1);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={styles.removeRowBtn}
                  onPress={() => {
                    triggerHaptic();
                    updateQuantity(meal.id, 0);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={13} color={tokens.error} />
                  <Text style={styles.removeRowText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </Card>

        {/* Delivery Address Preview */}
        <Card style={styles.sectionCard} padding="md">
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="location" size={18} color={tokens.leafGreen} />
            <Text style={styles.cardHeader}>Delivery Address</Text>
          </View>
          <Text style={styles.addressText}>
            {formattedAddress || '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru - 560038'}
          </Text>
          <View style={styles.etaPill}>
            <Ionicons name="time" size={14} color={tokens.leafGreen} />
            <Text style={styles.etaText}>Estimated delivery: 35-45 mins</Text>
          </View>
        </Card>

        {/* Bill Summary */}
        <Card style={styles.sectionCard} padding="md">
          <Text style={styles.cardHeader}>Bill Summary</Text>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Item Total</Text>
            <Text style={styles.billValue}>₹{itemTotal}</Text>
          </View>

          <View style={styles.billRow}>
            <View style={styles.feeLabelRow}>
              <Text style={styles.billLabel}>Home Delivery Fee</Text>
              <Badge label="Direct" variant="mint" size="sm" />
            </View>
            <Text style={styles.billValue}>₹{deliveryFee}</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Govt Taxes & Packaging (5%)</Text>
            <Text style={styles.billValue}>₹{taxes}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.billRowGrand}>
            <Text style={styles.grandLabel}>To Pay</Text>
            <Text style={styles.grandValue}>₹{grandTotal}</Text>
          </View>
        </Card>

        {/* Healthy Home Promise Strip */}
        <Card style={styles.promiseCard} padding="md">
          <Ionicons name="shield-checkmark" size={24} color={tokens.leafGreen} />
          <View style={styles.promiseDetails}>
            <Text style={styles.promiseTitle}>Zero Palm Oil Guarantee</Text>
            <Text style={styles.promiseDesc}>
              100% prepared in verified home kitchens with traditional unadulterated oils and pantry spices.
            </Text>
          </View>
        </Card>
      </ScrollView>

      {/* Floating Checkout Button */}
      <View style={styles.checkoutBar}>
        <View>
          <Text style={styles.checkoutBarTotal}>₹{grandTotal}</Text>
          <Text style={styles.checkoutBarSub}>Total Amount</Text>
        </View>

        <Button
          title="Proceed to Checkout"
          variant="primary"
          size="md"
          onPress={() => navigation.navigate('Checkout')}
          icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
          iconPosition="right"
          style={{ flex: 1, marginLeft: spacing.md }}
        />
      </View>

      <CookConflictModal />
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
  headerTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.text,
  },
  headerSubtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#FEF2F2',
    borderRadius: borderRadius.sm,
  },
  clearText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: tokens.error,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 120,
  },
  cookBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: 12,
  },
  cookAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#BBF7D0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cookInfo: {
    flex: 1,
  },
  cookTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cookTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: tokens.text,
  },
  cookNote: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    marginTop: 2,
  },
  itemsCard: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15,
    color: tokens.text,
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: tokens.borderSubtle,
  },
  itemImage: {
    width: 54,
    height: 54,
    borderRadius: borderRadius.sm,
    backgroundColor: '#F3EFE6',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: tokens.text,
    flex: 1,
  },
  itemPrice: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
  },
  itemTotalSub: {
    fontFamily: 'Poppins-Bold',
    color: tokens.deepGreen,
  },
  itemCalories: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  actionCol: {
    alignItems: 'flex-end',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.leafGreen,
    borderRadius: borderRadius.md,
    paddingVertical: 2,
    paddingHorizontal: 4,
    gap: 4,
    minHeight: 44,
    ...shadows.greenGlow,
  },
  stepBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepQuantity: {
    fontFamily: 'Poppins-Bold',
    fontSize: 14,
    color: '#FFFFFF',
    minWidth: 18,
    textAlign: 'center',
  },
  removeRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingTop: 6,
    paddingHorizontal: 4,
    minHeight: 32,
  },
  removeRowText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11,
    color: tokens.error,
  },
  sectionCard: {
    marginBottom: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    color: tokens.textSecondary,
    lineHeight: 18,
    marginTop: 2,
    marginBottom: 8,
  },
  etaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  etaText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 11,
    color: tokens.deepGreen,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  feeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  billRowGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandLabel: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: tokens.text,
  },
  grandValue: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
  },
  promiseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.lg,
  },
  promiseDetails: {
    flex: 1,
  },
  promiseTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13,
    color: tokens.deepGreen,
  },
  promiseDesc: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
    lineHeight: 16,
    marginTop: 2,
  },
  checkoutBar: {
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
  checkoutBarTotal: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: tokens.deepGreen,
  },
  checkoutBarSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11,
    color: tokens.muted,
  },
});
