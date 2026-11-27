import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { tokens } from '../../theme/colors';
import { fontFamilies } from '../../theme/typography';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic } from '../../utils/animation';
import { Order, OrderStatus } from '../../types';
import { FoodRelayMap } from '../../components/FoodRelayMap';
import { supabase, isSupabaseConfigured } from '../../api/supabase';
import { calculateHaversineDistanceKm, formatDistance } from '../../utils/distance';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

const STATUS_STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'placed', label: 'Placed', desc: 'Order received by kitchen' },
  { key: 'accepted', label: 'Accepted', desc: 'Home chef confirmed' },
  { key: 'preparing', label: 'Cooking', desc: 'Fresh home cooking' },
  { key: 'ready', label: 'Ready', desc: 'Packed fresh & hot' },
  { key: 'picked_up', label: 'On Way', desc: 'En route to your door' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your home meal!' },
];

export const CustomerTrackingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialOrder: Order = route.params?.order;

  const [order, setOrder] = useState<Order>(initialOrder);
  const [partnerLocation, setPartnerLocation] = useState<{ lat: number; lng: number; heading: number } | null>(null);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [isRatingSubmitted, setIsRatingSubmitted] = useState<boolean>(false);

  // 1. Fetch latest delivery location on mount & setup Supabase Realtime subscriptions
  useEffect(() => {
    if (!order?.id || !isSupabaseConfigured()) return;

    const fetchInitialLocation = async () => {
      try {
        const { data } = await supabase
          .from('delivery_locations')
          .select('*')
          .eq('order_id', order.id)
          .single();

        if (data) {
          setPartnerLocation({
            lat: data.lat,
            lng: data.lng,
            heading: data.heading || 0,
          });
        }
      } catch (e) {
        // ignore
      }
    };
    fetchInitialLocation();

    const orderChannel = supabase
      .channel(`tracking_order_${order.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${order.id}`,
        },
        (payload: any) => {
          if (payload.new) {
            setOrder((prev) => ({
              ...prev,
              status: payload.new.status,
              delivery_partner_id: payload.new.delivery_partner_id,
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'delivery_locations',
          filter: `order_id=eq.${order.id}`,
        },
        (payload: any) => {
          if (payload.new) {
            setPartnerLocation({
              lat: payload.new.lat,
              lng: payload.new.lng,
              heading: payload.new.heading || 0,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
    };
  }, [order?.id]);

  if (!order) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Order not found</Text>
        <Button
          title="Go Back"
          variant="primary"
          onPress={() => navigation.goBack()}
        />
      </View>
    );
  }

  const currentStepIdx = STATUS_STEPS.findIndex((s) => s.key === order.status);
  const isDelivered = order.status === 'delivered';
  const hasPartner = !!order.delivery_partner_id || order.status === 'picked_up';

  const kitchenCoord = {
    latitude: order.cook_latitude || 12.9784,
    longitude: order.cook_longitude || 77.6408,
  };
  const dropCoord = {
    latitude: order.delivery_latitude || 12.9716,
    longitude: order.delivery_longitude || 77.6350,
  };

  const partnerCoord = partnerLocation
    ? { latitude: partnerLocation.lat, longitude: partnerLocation.lng }
    : hasPartner
    ? kitchenCoord
    : undefined;

  const distKm = calculateHaversineDistanceKm(
    kitchenCoord.latitude,
    kitchenCoord.longitude,
    dropCoord.latitude,
    dropCoord.longitude
  );
  const etaMinutes = Math.max(15, Math.round(distKm * 4 + 10));

  const handleCallPartner = () => {
    triggerHaptic();
    const phone = order.delivery_partner?.phone || '+919876599887';
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Call', `Call partner at ${phone}`);
    });
  };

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
          <Text style={styles.headerTitle}>Order #{order.id}</Text>
          <Text style={styles.headerSubtitle}>
            {order.cook_name || 'Home Cook'} • ₹{order.total}
          </Text>
        </View>
        <Badge variant="status" status={order.status} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. ETA Card & Chip (Above Map) */}
        {!isDelivered ? (
          <Card style={styles.etaCard}>
            <View style={styles.etaIconCircle}>
              <Ionicons name="time" size={22} color={tokens.leafGreen} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.etaLabel}>ESTIMATED ARRIVAL</Text>
              <Text style={styles.etaValue}>
                {order.status === 'picked_up' ? `${Math.round(etaMinutes / 2)} mins` : `${etaMinutes} mins`}
              </Text>
              <Text style={styles.etaDesc}>
                {order.status === 'picked_up'
                  ? 'Delivery partner is en route with your fresh food'
                  : 'Home chef is preparing your meal with pure oils'}
              </Text>
            </View>
            <Badge
              label={formatDistance(distKm)}
              variant="mint"
              icon="navigate"
              size="sm"
            />
          </Card>
        ) : null}

        {/* 3. Live Status Timeline (Above Map) */}
        <Card style={styles.timelineCard}>
          <Text style={styles.timelineHeading}>Cooking & Delivery Journey</Text>

          <View style={styles.timelineList}>
            {STATUS_STEPS.map((step, idx) => {
              const isPast = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const isPending = idx > currentStepIdx;

              return (
                <View key={step.key} style={styles.timelineItem}>
                  <View style={styles.timelineIndicatorCol}>
                    <View
                      style={[
                        styles.indicatorCircle,
                        isPast && styles.circleDone,
                        isCurrent && styles.circleCurrent,
                        isPending && styles.circlePending,
                      ]}
                    >
                      {isPast ? (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      ) : isCurrent ? (
                        <View style={styles.currentInnerDot} />
                      ) : (
                        <View style={styles.pendingInnerDot} />
                      )}
                    </View>
                    {idx < STATUS_STEPS.length - 1 && (
                      <View
                        style={[
                          styles.timelineLine,
                          isPast && styles.lineDone,
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.timelineContentCol}>
                    <Text
                      style={[
                        styles.stepTitle,
                        isCurrent && styles.stepTitleCurrent,
                        isPending && styles.stepTitlePending,
                      ]}
                    >
                      {step.label}
                    </Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Card>

        {/* 4. Partner Card with 44px+ Call Button */}
        {hasPartner ? (
          <Card style={styles.partnerCard}>
            <View style={styles.partnerAvatar}>
              <Ionicons
                name={order.delivery_partner?.vehicle === 'Cycle' ? 'bicycle' : 'speedometer'}
                size={22}
                color={tokens.deepGreen}
              />
            </View>
            <View style={styles.partnerInfoCol}>
              <View style={styles.partnerNameRow}>
                <Text style={styles.partnerName}>
                  {order.delivery_partner?.full_name || 'Ramesh Kumar'}
                </Text>
                <Badge variant="verified" label="Partner" size="sm" />
              </View>
              <Text style={styles.partnerVehicle}>
                Delivering on {order.delivery_partner?.vehicle || 'Bike'} • Verified Fleet
              </Text>
            </View>
            <Button
              title="Call"
              size="sm"
              icon="call"
              onPress={handleCallPartner}
              style={styles.callButton}
            />
          </Card>
        ) : !isDelivered ? (
          <Card style={styles.findingPartnerCard}>
            <View style={styles.findingPulseCircle}>
              <Ionicons name="search" size={20} color={tokens.leafGreen} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.findingTitle}>
                {order.status === 'ready'
                  ? 'Assigning nearest delivery partner...'
                  : `${order.cook_name || 'Chef'} is cooking your meal`}
              </Text>
              <Text style={styles.findingSub}>
                A nearby partner will pick up your dabba as soon as it comes off the flame.
              </Text>
            </View>
          </Card>
        ) : null}

        {/* 5. Live Route Map with Smooth Partner Marker */}
        <FoodRelayMap
          kitchenCoord={kitchenCoord}
          kitchenName={order.cook_name || 'Home Kitchen'}
          dropCoord={dropCoord}
          dropAddress={order.delivery_address}
          partnerCoord={partnerCoord}
          partnerHeading={partnerLocation?.heading || 0}
          partnerName={order.delivery_partner?.full_name || 'Partner'}
          partnerVehicle={order.delivery_partner?.vehicle || 'Bike'}
          style={styles.map}
        />

        {/* 6. Post Delivery Rating Prompt */}
        {isDelivered && (
          <Card style={styles.ratingCard}>
            <View style={styles.celebrateCircle}>
              <Ionicons name="sparkles" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.ratingTitle}>How was your meal?</Text>
            <Text style={styles.ratingSub}>
              Rate the fresh home cooking by {order.cook_name || 'the chef'} and your delivery experience.
            </Text>

            {isRatingSubmitted ? (
              <View style={styles.ratingSuccessBox}>
                <Ionicons name="checkmark-circle" size={20} color={tokens.deepGreen} />
                <Text style={styles.ratingSuccessText}>
                  Thank you! Your feedback supports local home cooks.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => {
                        triggerHaptic();
                        setSelectedRating(star);
                      }}
                      activeOpacity={0.7}
                      style={{ padding: 6, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}
                    >
                      <Ionicons
                        name={star <= selectedRating ? 'star' : 'star-outline'}
                        size={32}
                        color={star <= selectedRating ? tokens.saffron : '#D1D5DB'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <Button
                  title="Submit Feedback"
                  variant="primary"
                  onPress={() => {
                    triggerHaptic();
                    setIsRatingSubmitted(true);
                  }}
                  style={{ alignSelf: 'center', minWidth: 180, minHeight: 44 }}
                />
              </>
            )}
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.warmCream,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: tokens.warmCream,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    color: tokens.text,
    marginBottom: spacing.md,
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
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.warmCream,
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
  headerSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  etaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 12,
  },
  etaIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  etaLabel: {
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    color: tokens.muted,
    letterSpacing: 0.5,
  },
  etaValue: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    color: tokens.text,
  },
  etaDesc: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  timelineCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  timelineHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
    marginBottom: spacing.sm,
  },
  timelineList: {
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    minHeight: 42,
  },
  timelineIndicatorCol: {
    alignItems: 'center',
    width: 24,
    marginRight: 12,
  },
  indicatorCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleDone: {
    backgroundColor: tokens.leafGreen,
  },
  circleCurrent: {
    backgroundColor: tokens.leafGreen,
    borderWidth: 2,
    borderColor: tokens.freshMint,
  },
  circlePending: {
    backgroundColor: tokens.surface,
    borderWidth: 1.5,
    borderColor: '#E8DFC8',
  },
  currentInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  pendingInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: tokens.muted,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E8DFC8',
    marginVertical: 2,
  },
  lineDone: {
    backgroundColor: tokens.leafGreen,
  },
  timelineContentCol: {
    flex: 1,
    paddingBottom: 10,
  },
  stepTitle: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
  },
  stepTitleCurrent: {
    color: tokens.leafGreen,
    fontFamily: fontFamilies.bold,
  },
  stepTitlePending: {
    color: tokens.muted,
  },
  stepDesc: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  partnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 12,
  },
  partnerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  partnerInfoCol: {
    flex: 1,
  },
  partnerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  partnerName: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
  },
  partnerVehicle: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 2,
  },
  callButton: {
    minWidth: 80,
    minHeight: 44,
  },
  findingPartnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.freshMint,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 12,
  },
  findingPulseCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: tokens.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  findingTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.deepGreen,
  },
  findingSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    lineHeight: 15,
    marginTop: 2,
  },
  map: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  ratingCard: {
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: tokens.leafGreen,
    marginBottom: spacing.md,
  },
  celebrateCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  ratingTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    color: tokens.text,
    marginBottom: 4,
  },
  ratingSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: spacing.md,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  ratingSuccessBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.freshMint,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  ratingSuccessText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
});
