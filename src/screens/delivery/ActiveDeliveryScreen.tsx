import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { tokens } from '../../theme/colors';
import { fontFamilies } from '../../theme/typography';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SlideToConfirm } from '../../components/SlideToConfirm';
import { triggerHaptic } from '../../utils/animation';
import { useDelivery } from '../../context/DeliveryContext';
import { useAuth } from '../../context/AuthContext';
import { FoodRelayMap } from '../../components/FoodRelayMap';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export const ActiveDeliveryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { profile } = useAuth();
  const { activeDelivery, updateStatus, currentLocation } = useDelivery();

  const [isUpdating, setIsUpdating] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [earnedFee, setEarnedFee] = useState(25);

  if (!activeDelivery) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-circle-outline" size={64} color={tokens.leafGreen} />
        <Text style={styles.emptyTitle}>No Active Delivery</Text>
        <Text style={styles.emptySub}>
          You don't have any ongoing delivery right now. Check available orders on the dashboard!
        </Text>
        <Button
          title="Back to Dashboard"
          variant="primary"
          onPress={() => navigation.goBack()}
        />
      </View>
    );
  }

  const isPickedUp = activeDelivery.status === 'picked_up';

  const handleCall = (phone?: string) => {
    triggerHaptic();
    const targetPhone = phone || '+919876543210';
    Linking.openURL(`tel:${targetPhone}`).catch(() => {
      Alert.alert('Calling unavailable', `Phone number: ${targetPhone}`);
    });
  };

  const handleStatusAdvance = async () => {
    triggerHaptic();
    setIsUpdating(true);
    const nextStatus = isPickedUp ? 'delivered' : 'picked_up';
    const fee = activeDelivery.delivery_fee || 25;
    setEarnedFee(fee);

    const res = await updateStatus(activeDelivery.id, nextStatus);
    setIsUpdating(false);

    if (res.success) {
      if (nextStatus === 'delivered') {
        setSuccessModalVisible(true);
      }
    } else {
      Alert.alert('Update Failed', res.message || 'Could not update status. Please try again.');
    }
  };

  const kitchenCoord = {
    latitude: activeDelivery.cook_latitude || 12.9784,
    longitude: activeDelivery.cook_longitude || 77.6408,
  };

  const dropCoord = {
    latitude: activeDelivery.delivery_latitude || 12.9716,
    longitude: activeDelivery.delivery_longitude || 77.6350,
  };

  const partnerCoord = currentLocation
    ? { latitude: currentLocation.lat, longitude: currentLocation.lng }
    : kitchenCoord;

  return (
    <View style={styles.container}>
      {/* 1. Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic();
            navigation.goBack();
          }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={tokens.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Order #{activeDelivery.id}</Text>
          <Text style={styles.headerSub}>
            {isPickedUp ? 'En Route to Customer' : 'Heading to Kitchen'}
          </Text>
        </View>
        <Badge
          variant="saffron"
          label={`₹${activeDelivery.delivery_fee || 25}`}
          size="md"
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. Live Route Map */}
        <FoodRelayMap
          kitchenCoord={kitchenCoord}
          kitchenName={activeDelivery.cook_name || 'Home Kitchen'}
          dropCoord={dropCoord}
          dropAddress={activeDelivery.delivery_address}
          partnerCoord={partnerCoord}
          partnerHeading={currentLocation?.heading || 0}
          partnerName={profile?.full_name || 'You'}
          partnerVehicle={profile?.vehicle || 'Bike'}
          style={styles.map}
        />

        {/* 3. Status Progress Bar */}
        <Card style={styles.stepCard}>
          <View style={styles.stepRow}>
            <View style={[styles.stepDot, styles.stepDotDone]}>
              <Ionicons name="checkmark" size={12} color="#FFFFFF" />
            </View>
            <View style={[styles.stepLine, isPickedUp && styles.stepLineDone]} />
            <View style={[styles.stepDot, isPickedUp ? styles.stepDotDone : styles.stepDotActive]}>
              <Ionicons
                name={isPickedUp ? 'checkmark' : 'bicycle'}
                size={12}
                color={isPickedUp ? '#FFFFFF' : tokens.deepGreen}
              />
            </View>
            <View style={styles.stepLine} />
            <View style={styles.stepDot}>
              <Ionicons name="home" size={12} color={tokens.muted} />
            </View>
          </View>
          <View style={styles.stepLabelRow}>
            <Text style={styles.stepLabelDone}>Kitchen Ready</Text>
            <Text style={isPickedUp ? styles.stepLabelDone : styles.stepLabelActive}>
              {isPickedUp ? 'Picked Up' : 'Pickup in progress'}
            </Text>
            <Text style={styles.stepLabelPending}>Drop Off</Text>
          </View>
        </Card>

        {/* 4. Stop Information Cards */}
        {/* Step A: Kitchen Info */}
        <Card style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.pinCircleKitchen}>
              <Ionicons name="restaurant" size={14} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSectionTag}>STEP 1: PICKUP</Text>
              <Text style={styles.cardName}>{activeDelivery.cook_name || 'Home Kitchen'}</Text>
              <Text style={styles.cardAddress}>{activeDelivery.cook_address || 'Indiranagar, Bengaluru'}</Text>
            </View>
            <TouchableOpacity
              style={styles.callCircleBtn}
              onPress={() => handleCall('+919876543210')}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Dabba checklist */}
          <View style={styles.itemsChecklist}>
            <Text style={styles.checklistTitle}>Items to verify in hot bag:</Text>
            {(activeDelivery.order_items || []).map((it, idx) => (
              <View key={idx} style={styles.checkItemRow}>
                <Ionicons name="checkbox" size={16} color={tokens.leafGreen} />
                <Text style={styles.checkItemName}>
                  {it.qty}× {it.name}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Step B: Customer Info */}
        <Card style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.pinCircleCustomer}>
              <Ionicons name="home" size={14} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardSectionTag}>STEP 2: DELIVER TO CUSTOMER</Text>
              <Text style={styles.cardName}>
                {activeDelivery.customer_name || 'Customer'}
              </Text>
              <Text style={styles.cardAddress}>
                {activeDelivery.delivery_address}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.callCircleBtn}
              onPress={() => handleCall(activeDelivery.customer_phone || '+919876512345')}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.paymentMethodNotice}>
            <Ionicons name="wallet-outline" size={16} color={tokens.deepGreen} />
            <Text style={styles.paymentMethodText}>
              Collect: <Text style={styles.boldText}>₹{activeDelivery.total}</Text> ({activeDelivery.payment_method || 'Cash on Delivery'})
            </Text>
          </View>
        </Card>
      </ScrollView>

      {/* 5. Slide to Confirm Action */}
      <View style={styles.bottomBar}>
        <SlideToConfirm
          label={
            isUpdating
              ? 'Updating Status...'
              : isPickedUp
              ? 'Slide to Confirm Delivery ➔'
              : 'Slide to Confirm Pickup ➔'
          }
          icon={isPickedUp ? 'checkmark-done' : 'bag-handle'}
          onConfirm={handleStatusAdvance}
          disabled={isUpdating}
          color={isPickedUp ? tokens.deepGreen : tokens.leafGreen}
          trackColor={tokens.freshMint}
        />
      </View>

      {/* 6. Success Modal */}
      <Modal visible={successModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.successModalCard}>
            <View style={styles.successCircle}>
              <Ionicons name="checkmark-done-sharp" size={42} color="#FFFFFF" />
            </View>
            <Text style={styles.successTitle}>Delivery Completed!</Text>
            <Text style={styles.successSub}>
              Great job! You delivered fresh healthy food safely to the customer.
            </Text>

            <View style={styles.earningBox}>
              <Text style={styles.earningBoxLabel}>Trip Earning Added</Text>
              <Text style={styles.earningBoxValue}>+₹{earnedFee}</Text>
            </View>

            <Button
              title="Back to Dashboard"
              variant="primary"
              onPress={() => {
                triggerHaptic();
                setSuccessModalVisible(false);
                navigation.navigate('DeliveryHome');
              }}
              style={{ width: '100%' }}
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.background,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: tokens.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    color: tokens.text,
    marginTop: 12,
  },
  emptySub: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    marginBottom: 20,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 54 : 44,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadows.soft,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: tokens.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8DFC8',
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.text,
  },
  headerSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 120,
  },
  map: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  stepCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E8DFC8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotDone: {
    backgroundColor: tokens.leafGreen,
  },
  stepDotActive: {
    backgroundColor: tokens.mint,
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: '#E8DFC8',
    marginHorizontal: 4,
  },
  stepLineDone: {
    backgroundColor: tokens.leafGreen,
  },
  stepLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepLabelDone: {
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    color: tokens.leafGreen,
  },
  stepLabelActive: {
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    color: tokens.deepGreen,
  },
  stepLabelPending: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: tokens.muted,
  },
  card: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  pinCircleKitchen: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: tokens.saffron,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinCircleCustomer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardSectionTag: {
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    color: tokens.muted,
    letterSpacing: 0.5,
  },
  cardName: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
    marginTop: 2,
  },
  cardAddress: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
    lineHeight: 16,
  },
  callCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.soft,
  },
  itemsChecklist: {
    marginTop: spacing.md,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    gap: 6,
  },
  checklistTitle: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.muted,
    marginBottom: 4,
  },
  checkItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkItemName: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    color: tokens.text,
  },
  paymentMethodNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.mint,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  paymentMethodText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.text,
  },
  boldText: {
    fontFamily: fontFamilies.bold,
    color: tokens.deepGreen,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: tokens.surface,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    ...shadows.floating,
  },
  bigActionBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 36, 29, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  successModalCard: {
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  successCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  successTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    color: tokens.text,
    marginBottom: 6,
  },
  successSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: spacing.lg,
  },
  earningBox: {
    backgroundColor: tokens.mint,
    borderRadius: borderRadius.lg,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginBottom: spacing.lg,
    width: '100%',
  },
  earningBoxLabel: {
    fontFamily: fontFamilies.bold,
    fontSize: 11,
    color: tokens.deepGreen,
    textTransform: 'uppercase',
  },
  earningBoxValue: {
    fontFamily: fontFamilies.bold,
    fontSize: 26,
    color: tokens.deepGreen,
    marginTop: 2,
  },
});
