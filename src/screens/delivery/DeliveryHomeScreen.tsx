import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  RefreshControl,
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
import { SectionHeader } from '../../components/ui/SectionHeader';
import { triggerHaptic } from '../../utils/animation';
import { useAuth } from '../../context/AuthContext';
import { useDelivery } from '../../context/DeliveryContext';
import { useLocation } from '../../context/LocationContext';
import { calculateHaversineDistanceKm, formatDistance } from '../../utils/distance';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { EmptyState } from '../../components/EmptyState';
import { LinearGradient } from 'expo-linear-gradient';

export const DeliveryHomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { profile, signOut, selectRole } = useAuth();
  const {
    isOnline,
    setIsOnline,
    availableOrders,
    activeDelivery,
    completedDeliveries,
    totalEarnings,
    claimOrder,
    refreshAvailableOrders,
  } = useDelivery();
  const { latitude, longitude } = useLocation();

  const [refreshing, setRefreshing] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAvailableOrders();
    setRefreshing(false);
  };

  const handleClaim = async (orderId: string) => {
    triggerHaptic();
    setClaimingId(orderId);
    const res = await claimOrder(orderId);
    setClaimingId(null);

    if (res.success) {
      navigation.navigate('ActiveDelivery');
    } else {
      Alert.alert('Order Not Available', res.message || 'Unable to claim this order.');
    }
  };

  const handleSwitchToCustomer = async () => {
    triggerHaptic();
    await selectRole('customer');
  };

  return (
    <View style={styles.container}>
      {/* 1. Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerProfile}>
          <View style={styles.avatar}>
            <Ionicons
              name={profile?.vehicle === 'Cycle' ? 'bicycle' : 'speedometer'}
              size={20}
              color={tokens.deepGreen}
            />
          </View>
          <View>
            <Text style={styles.partnerName}>{profile?.full_name || 'Delivery Partner'}</Text>
            <View style={styles.vehicleBadgeRow}>
              <Badge
                variant="mint"
                label={`${profile?.vehicle || 'Bike'} • Verified`}
                size="sm"
              />
            </View>
          </View>
        </View>

        {/* Top Actions */}
        <View style={styles.topActionsRow}>
          <TouchableOpacity
            style={styles.switchRoleBtn}
            onPress={handleSwitchToCustomer}
            activeOpacity={0.8}
          >
            <Ionicons name="swap-horizontal" size={15} color={tokens.deepGreen} />
            <Text style={styles.switchRoleText}>Customer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic();
              signOut();
            }}
            style={styles.logoutBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={18} color={tokens.muted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Online / Offline Toggle Banner */}
      <Card style={styles.statusBanner}>
        <View style={styles.statusInfoRow}>
          <View style={[styles.statusDot, isOnline ? styles.dotGreen : styles.dotGray]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>
              {isOnline ? 'Online & Ready for Pickups' : 'You are Offline'}
            </Text>
            <Text style={styles.statusSub}>
              {isOnline
                ? 'Available orders appear below in real-time'
                : 'Go online to receive home delivery requests'}
            </Text>
          </View>
        </View>
        <Switch
          value={isOnline}
          onValueChange={(val) => {
            triggerHaptic();
            setIsOnline(val);
          }}
          trackColor={{ false: '#E8DFC8', true: tokens.mint }}
          thumbColor={isOnline ? tokens.leafGreen : '#FFFFFF'}
          style={{ transform: [{ scaleX: 1.15 }, { scaleY: 1.15 }] }}
        />
      </Card>

      {/* 3. Earnings & Stats Bar */}
      <Card style={styles.statsBar}>
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>Today's Earnings</Text>
          <Text style={styles.statValue}>₹{totalEarnings}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>Completed Trips</Text>
          <Text style={styles.statValue}>{completedDeliveries.length}</Text>
        </View>
        <View style={styles.statDivider} />
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => {
            triggerHaptic();
            setHistoryModalVisible(true);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="receipt-outline" size={15} color={tokens.deepGreen} />
          <Text style={styles.historyBtnText}>History</Text>
        </TouchableOpacity>
      </Card>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[tokens.leafGreen]}
            tintColor={tokens.leafGreen}
          />
        }
      >
        {/* 4. Ongoing Active Delivery Banner */}
        {activeDelivery && (
          <TouchableOpacity
            onPress={() => {
              triggerHaptic();
              navigation.navigate('ActiveDelivery');
            }}
            activeOpacity={0.9}
            style={styles.activeDeliveryWrapper}
          >
            <LinearGradient
              colors={[tokens.deepGreen, tokens.leafGreen]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.activeDeliveryCard}
            >
              <View style={styles.activeBadgeRow}>
                <View style={styles.activePulse}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeBadgeText}>ACTIVE DELIVERY IN PROGRESS</Text>
                </View>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </View>

              <Text style={styles.activeCardTitle} numberOfLines={1}>
                {activeDelivery.cook_name || 'Home Kitchen'} ➔ {activeDelivery.delivery_address}
              </Text>
              <Text style={styles.activeCardStatus}>
                Status: <Text style={styles.boldStatus}>{activeDelivery.status.toUpperCase()}</Text> • Earning: ₹{activeDelivery.delivery_fee || 25}
              </Text>
              <View style={styles.openActiveBar}>
                <Text style={styles.openActiveText}>Tap to Open Live Map & Navigation</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* 5. Section Header for Available Orders */}
        <SectionHeader
          title={`Ready for Pickup (${availableOrders.length})`}
          subtitle="Fresh home meals packed and waiting for delivery"
          style={{ marginBottom: spacing.sm, marginTop: spacing.xs }}
        />

        {!isOnline ? (
          <EmptyState
            icon="pause-circle-outline"
            title="You are currently Offline"
            subtitle="Switch on the Online toggle above to start receiving local delivery orders from neighborhood kitchens."
            actionLabel="Go Online"
            onAction={() => {
              triggerHaptic();
              setIsOnline(true);
            }}
          />
        ) : availableOrders.length === 0 ? (
          <EmptyState
            icon="bicycle-outline"
            title="No orders waiting right now"
            subtitle="Home chefs are currently cooking. Fresh orders will appear here automatically as soon as kitchens mark them Ready!"
          />
        ) : (
          availableOrders.map((order) => {
            const kitchenLat = order.cook_latitude || 12.9784;
            const kitchenLng = order.cook_longitude || 77.6408;
            const distFromPartner =
              latitude && longitude
                ? calculateHaversineDistanceKm(latitude, longitude, kitchenLat, kitchenLng)
                : 1.2;

            const earning = order.delivery_fee || 25;
            const isClaiming = claimingId === order.id;

            return (
              <Card key={order.id} style={styles.orderCard}>
                {/* Top Info */}
                <View style={styles.orderCardTop}>
                  <View>
                    <Text style={styles.orderIdText}>Order #{order.id}</Text>
                    <Text style={styles.orderTimeText}>
                      Ready {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Badge
                    variant="saffron"
                    label={`Earn ₹${earning}`}
                    size="md"
                  />
                </View>

                {/* Pickup from Kitchen */}
                <View style={styles.routeRow}>
                  <View style={styles.pinCircleKitchen}>
                    <Ionicons name="restaurant" size={13} color="#FFFFFF" />
                  </View>
                  <View style={styles.routeTextCol}>
                    <Text style={styles.routeLabel}>PICKUP FROM</Text>
                    <Text style={styles.kitchenName}>{order.cook_name || 'Home Kitchen'}</Text>
                    <Text style={styles.kitchenAddress}>{order.cook_address || 'Indiranagar Kitchen'}</Text>
                  </View>
                  <View style={styles.distanceTag}>
                    <Ionicons name="navigate" size={10} color={tokens.leafGreen} />
                    <Text style={styles.distanceText}>{formatDistance(distFromPartner)}</Text>
                  </View>
                </View>

                {/* Dotted Connection */}
                <View style={styles.connectLine} />

                {/* Drop off to Customer */}
                <View style={styles.routeRow}>
                  <View style={styles.pinCircleCustomer}>
                    <Ionicons name="home" size={13} color="#FFFFFF" />
                  </View>
                  <View style={styles.routeTextCol}>
                    <Text style={styles.routeLabel}>DELIVER TO</Text>
                    <Text style={styles.customerAddress} numberOfLines={2}>
                      {order.delivery_address}
                    </Text>
                  </View>
                </View>

                {/* Items Summary */}
                <View style={styles.itemsSummaryBox}>
                  <Ionicons name="cube-outline" size={14} color={tokens.muted} />
                  <Text style={styles.itemsSummaryText} numberOfLines={1}>
                    {(order.order_items || []).map((i) => `${i.qty}× ${i.name}`).join(', ') || '1 Home Meal Dabba'}
                  </Text>
                </View>

                {/* Accept Button */}
                <Button
                  title={activeDelivery ? 'Finish Active Delivery First' : isClaiming ? 'Claiming...' : `Accept & Earn ₹${earning}`}
                  variant="primary"
                  icon="checkmark-sharp"
                  loading={isClaiming}
                  disabled={!!activeDelivery || isClaiming}
                  onPress={() => handleClaim(order.id)}
                  style={styles.acceptBtn}
                />
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* 6. Delivery History Modal */}
      <Modal
        visible={historyModalVisible}
        animationType="slide"
        onRequestClose={() => setHistoryModalVisible(false)}
      >
        <View style={styles.historyModalContainer}>
          <View style={styles.historyHeader}>
            <View>
              <Text style={styles.historyTitle}>Delivery History</Text>
              <Text style={styles.historySub}>
                Total: ₹{totalEarnings} • {completedDeliveries.length} completed trips
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setHistoryModalVisible(false);
              }}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={22} color={tokens.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: spacing.md }}>
            {completedDeliveries.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="No completed deliveries yet"
                subtitle="Your finished orders and trip payouts will show here."
              />
            ) : (
              completedDeliveries.map((d, index) => (
                <Card key={index} style={styles.historyCard}>
                  <View style={styles.historyCardTop}>
                    <Text style={styles.historyId}>#{d.id}</Text>
                    <Text style={styles.historyPayout}>+₹{d.delivery_fee || 25}</Text>
                  </View>
                  <Text style={styles.historyRoute}>
                    {d.cook_name || 'Home Kitchen'} ➔ {d.delivery_address}
                  </Text>
                  <View style={styles.completedTag}>
                    <Ionicons name="checkmark-done" size={14} color={tokens.leafGreen} />
                    <Text style={styles.completedTagText}>Delivered successfully</Text>
                  </View>
                </Card>
              ))
            )}
          </ScrollView>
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
  header: {
    paddingTop: Platform.OS === 'ios' ? 54 : 44,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.soft,
  },
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: tokens.mint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  partnerName: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  vehicleBadgeRow: {
    marginTop: 2,
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchRoleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.mint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  switchRoleText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  logoutBtn: {
    padding: 6,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  statusInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotGreen: {
    backgroundColor: tokens.leafGreen,
  },
  dotGray: {
    backgroundColor: tokens.muted,
  },
  statusTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
  },
  statusSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.muted,
  },
  statValue: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: tokens.text,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#F1E9D6',
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: tokens.mint,
    borderRadius: borderRadius.md,
  },
  historyBtnText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  activeDeliveryWrapper: {
    marginBottom: spacing.md,
  },
  activeDeliveryCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    ...shadows.card,
  },
  activeBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activePulse: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: tokens.mint,
  },
  activeBadgeText: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  activeCardTitle: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    marginBottom: 4,
  },
  activeCardStatus: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    marginBottom: 10,
  },
  boldStatus: {
    fontFamily: fontFamilies.bold,
    color: '#FFFFFF',
  },
  openActiveBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  openActiveText: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
  },
  orderCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  orderCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderIdText: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  orderTimeText: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pinCircleKitchen: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: tokens.saffron,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  pinCircleCustomer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  routeTextCol: {
    flex: 1,
  },
  routeLabel: {
    fontFamily: fontFamilies.bold,
    fontSize: 10,
    color: tokens.muted,
    letterSpacing: 0.5,
  },
  kitchenName: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    color: tokens.text,
  },
  kitchenAddress: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
  },
  customerAddress: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: tokens.text,
    lineHeight: 18,
  },
  distanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.mint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  distanceText: {
    fontFamily: fontFamilies.bold,
    fontSize: 11,
    color: tokens.deepGreen,
  },
  connectLine: {
    width: 2,
    height: 16,
    backgroundColor: '#E8DFC8',
    marginLeft: 11,
    marginVertical: 4,
  },
  itemsSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF7EE',
    padding: 10,
    borderRadius: borderRadius.md,
    marginVertical: 12,
  },
  itemsSummaryText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.text,
    flex: 1,
  },
  acceptBtn: {
    marginTop: 4,
    minHeight: 48,
  },
  historyModalContainer: {
    flex: 1,
    backgroundColor: tokens.background,
  },
  historyHeader: {
    paddingTop: Platform.OS === 'ios' ? 54 : 24,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.soft,
  },
  historyTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    color: tokens.text,
  },
  historySub: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  historyCard: {
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  historyCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyId: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
  },
  historyPayout: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.leafGreen,
  },
  historyRoute: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginBottom: 8,
  },
  completedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completedTagText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.deepGreen,
  },
});
