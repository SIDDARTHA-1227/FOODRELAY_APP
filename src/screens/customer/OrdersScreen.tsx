import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeInDown,
} from 'react-native-reanimated';
import { useOrders } from '../../context/OrderContext';
import { useCart } from '../../context/CartContext';
import { Order, OrderStatus } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { useNavigation } from '@react-navigation/native';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic } from '../../utils/animation';

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap; step: number }
> = {
  placed: {
    label: 'Order Placed',
    color: tokens.saffron,
    bg: tokens.saffronLight,
    icon: 'time-outline',
    step: 1,
  },
  accepted: {
    label: 'Accepted by Chef',
    color: '#0284C7',
    bg: '#E0F2FE',
    icon: 'checkmark-circle-outline',
    step: 2,
  },
  preparing: {
    label: 'Cooking in Kitchen',
    color: '#B45309',
    bg: '#FEF3C7',
    icon: 'flame-outline',
    step: 3,
  },
  ready: {
    label: 'Ready for Pickup',
    color: tokens.leafGreen,
    bg: tokens.freshMint,
    icon: 'bag-handle-outline',
    step: 4,
  },
  picked_up: {
    label: 'Out for Delivery',
    color: '#0284C7',
    bg: '#E0F2FE',
    icon: 'bicycle-outline',
    step: 4.5,
  },
  delivered: {
    label: 'Delivered',
    color: '#4B5563',
    bg: '#F3F4F6',
    icon: 'bag-check-outline',
    step: 5,
  },
  cancelled: {
    label: 'Cancelled',
    color: tokens.error,
    bg: '#FEE2E2',
    icon: 'close-circle-outline',
    step: 0,
  },
};

export const OrdersScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { orders, isLoading, refreshOrders } = useOrders();
  const { addToCart } = useCart();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshOrders();
    setRefreshing(false);
  };

  const handleReorder = (order: Order) => {
    triggerHaptic();
    if (order.order_items && order.order_items.length > 0) {
      order.order_items.forEach((item) => {
        addToCart({
          id: (item.meal_id || item.id || `reorder_${Date.now()}`).toString(),
          name: item.name,
          price: item.price,
          calories: 400,
          prep_time_min: 25,
          image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
          is_veg: true,
          diet_tags: ['High Protein'],
          description: 'Fresh homestyle preparation',
          ingredients: ['Pure cold-pressed oil', 'Home pantry spices'],
          cook_id: order.cook_id || 'cook_sunita',
          cook_name: order.cook_name || 'Home Cook',
          is_available: true,
        });
      });
    }
    navigation.navigate('Cart');
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return (
        d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
        ', ' +
        d.toLocaleDateString([], { month: 'short', day: 'numeric' })
      );
    } catch {
      return 'Today';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Orders</Text>
          <Text style={styles.headerSubtitle}>Live tracking & home meal history</Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic();
            onRefresh();
          }}
          style={styles.refreshBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={18} color={tokens.leafGreen} />
        </TouchableOpacity>
      </View>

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
        {orders.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            subtitle="When you order wholesome meals from our verified neighborhood home cooks, you can track their cooking progress here."
            actionLabel="Discover Meals"
            onAction={() => navigation.navigate('Home')}
          />
        ) : (
          orders.map((order, index) => {
            const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.placed;
            const isLive = order.status !== 'delivered' && order.status !== 'cancelled';

            return (
              <Animated.View
                key={order.id}
                entering={FadeInDown.delay(Math.min(index * 60, 240)).duration(240)}
              >
                <Card style={styles.orderCard} padding="md">
                  {/* Top Info */}
                  <View style={styles.orderTopRow}>
                    <View>
                      <Text style={styles.orderId}>Order #{order.id}</Text>
                      <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
                    </View>

                    {/* Status Badge */}
                    <View style={[styles.statusBadge, { backgroundColor: config.bg }]}>
                      <Ionicons name={config.icon} size={14} color={config.color} />
                      <Text style={[styles.statusBadgeText, { color: config.color }]}>
                        {config.label}
                      </Text>
                    </View>
                  </View>

                  {/* Progress Stepper for live orders */}
                  {isLive && (
                    <View style={styles.progressContainer}>
                      <View style={styles.progressBarBg}>
                        <View
                          style={[
                            styles.progressBarFill,
                            { width: `${Math.min(config.step * 25, 100)}%` },
                          ]}
                        />
                      </View>
                      <View style={styles.stepLabelsRow}>
                        <Text style={[styles.stepLabel, config.step >= 1 && styles.stepLabelActive]}>
                          Placed
                        </Text>
                        <Text style={[styles.stepLabel, config.step >= 2 && styles.stepLabelActive]}>
                          Accepted
                        </Text>
                        <Text style={[styles.stepLabel, config.step >= 3 && styles.stepLabelActive]}>
                          Cooking
                        </Text>
                        <Text style={[styles.stepLabel, config.step >= 4 && styles.stepLabelActive]}>
                          Ready
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Cook & Kitchen */}
                  <View style={styles.cookSection}>
                    <Ionicons name="restaurant-outline" size={16} color={tokens.deepGreen} />
                    <Text style={styles.cookName}>{order.cook_name || 'Home Cook Kitchen'}</Text>
                  </View>

                  {/* Items Summary */}
                  <View style={styles.itemsSummary}>
                    {order.order_items?.map((item, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <Text style={styles.itemQuantity}>{item.qty}×</Text>
                        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                        <Text style={styles.itemPrice}>₹{item.price * item.qty}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Order Footer */}
                  <View style={styles.orderFooter}>
                    <View>
                      <Text style={styles.totalLabel}>Total Paid</Text>
                      <Text style={styles.totalValue}>₹{order.total}</Text>
                    </View>

                    <View style={styles.actionBtnsRow}>
                      {isLive ? (
                        <Button
                          title="Track Live"
                          variant="primary"
                          size="sm"
                          onPress={() => navigation.navigate('CustomerTracking', { order })}
                          icon="navigate-outline"
                          style={{ minHeight: 44 }}
                        />
                      ) : (
                        <Button
                          title="Reorder"
                          variant="secondary"
                          size="sm"
                          onPress={() => handleReorder(order)}
                          icon="cart-outline"
                          style={{ minHeight: 44 }}
                        />
                      )}
                    </View>
                  </View>
                </Card>
              </Animated.View>
            );
          })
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
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 42,
    paddingHorizontal: spacing.md,
    paddingBottom: 14,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.soft,
  },
  headerTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    color: tokens.text,
  },
  headerSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  orderCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  orderId: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  orderDate: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  statusBadgeText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
  },
  progressContainer: {
    marginVertical: spacing.sm,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#F1E9D6',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: tokens.leafGreen,
    borderRadius: 3,
  },
  stepLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stepLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 10,
    color: tokens.muted,
  },
  stepLabelActive: {
    fontFamily: fontFamilies.bold,
    color: tokens.leafGreen,
  },
  cookSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    marginBottom: spacing.xs,
  },
  cookName: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.deepGreen,
  },
  itemsSummary: {
    paddingVertical: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  itemQuantity: {
    fontFamily: fontFamilies.bold,
    fontSize: 12,
    color: tokens.leafGreen,
    width: 24,
  },
  itemName: {
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.text,
  },
  itemPrice: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.text,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    marginTop: 6,
  },
  totalLabel: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  totalValue: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.deepGreen,
  },
  actionBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
