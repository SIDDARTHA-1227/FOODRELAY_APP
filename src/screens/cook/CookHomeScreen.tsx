import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Modal,
  Image,
  Alert,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
  FadeInDown,
} from 'react-native-reanimated';
import { tokens } from '../../theme/colors';
import { fontFamilies } from '../../theme/typography';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';
import { useAuth } from '../../context/AuthContext';
import { useMeals } from '../../context/MealContext';
import { useOrders } from '../../context/OrderContext';
import { MealItem } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { supabase, isSupabaseConfigured } from '../../api/supabase';

const AVAILABLE_TAGS = ['High Protein', 'Low Oil', 'Diabetic Friendly', 'Vegan', 'Millet', 'Satvik'];

export const CookHomeScreen: React.FC = () => {
  const { profile, selectRole, updateProfileLocation } = useAuth();
  const { meals, addMeal, updateMeal, refreshMeals } = useMeals();
  const { orders, updateOrderStatus, refreshOrders } = useOrders();

  const [isKitchenOpen, setIsKitchenOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'menu'>('orders');
  const [refreshing, setRefreshing] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  const reduceMotion = useReduceMotion();
  const newOrderPulse = useSharedValue(1);

  // Live order updates with Supabase Realtime + New order haptic & animation
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const channel = supabase
      .channel('cook_live_orders_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        () => {
          triggerHaptic();
          if (!reduceMotion) {
            newOrderPulse.value = withSequence(
              withSpring(1.08, { damping: 4 }),
              withSpring(1)
            );
          }
          refreshOrders();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        () => {
          refreshOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshOrders, reduceMotion]);

  const handleUpdateKitchenLocation = async () => {
    triggerHaptic();
    setDetectingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow location access to save your accurate home kitchen coordinates.'
        );
        setDetectingLocation(false);
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const rev = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      let area = 'Indiranagar';
      let addr = '';
      if (rev && rev[0]) {
        const item = rev[0];
        area = item.district || item.subregion || item.city || 'Indiranagar';
        addr = [item.name, item.street, area, item.city, item.postalCode].filter(Boolean).join(', ');
      }

      await updateProfileLocation(
        pos.coords.latitude,
        pos.coords.longitude,
        addr || `${area}, Bengaluru`,
        area,
        'Bengaluru'
      );

      Alert.alert(
        'Kitchen Location Saved! 📍',
        `Your home kitchen coordinates have been updated to:\n${addr || area}\n\nNearby customers and delivery partners will now see accurate distances and live route maps.`
      );
    } catch (e: any) {
      Alert.alert('Location Error', e?.message || 'Could not fetch current coordinates.');
    } finally {
      setDetectingLocation(false);
    }
  };

  // Add/Edit Meal Modal State
  const [isMealModalVisible, setIsMealModalVisible] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mealName, setMealName] = useState('');
  const [mealPrice, setMealPrice] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [mealPrepTime, setMealPrepTime] = useState('30');
  const [mealPhotoUrl, setMealPhotoUrl] = useState('');
  const [mealIsVeg, setMealIsVeg] = useState(true);
  const [mealTags, setMealTags] = useState<string[]>(['High Protein']);
  const [mealDescription, setMealDescription] = useState('');

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshMeals(), refreshOrders()]);
    setRefreshing(false);
  };

  const handleOpenAddModal = () => {
    triggerHaptic();
    setEditingMealId(null);
    setMealName('');
    setMealPrice('');
    setMealCalories('');
    setMealPrepTime('25');
    setMealPhotoUrl('https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80');
    setMealIsVeg(true);
    setMealTags(['High Protein', 'Low Oil']);
    setMealDescription('');
    setIsMealModalVisible(true);
  };

  const handleOpenEditModal = (meal: MealItem) => {
    triggerHaptic();
    setEditingMealId(meal.id);
    setMealName(meal.name);
    setMealPrice(meal.price.toString());
    setMealCalories(meal.calories.toString());
    setMealPrepTime(meal.prep_time_min.toString());
    setMealPhotoUrl(meal.image_url);
    setMealIsVeg(meal.is_veg);
    setMealTags(meal.diet_tags || []);
    setMealDescription(meal.description);
    setIsMealModalVisible(true);
  };

  const toggleTag = (tag: string) => {
    triggerHaptic();
    if (mealTags.includes(tag)) {
      setMealTags(mealTags.filter((t) => t !== tag));
    } else {
      setMealTags([...mealTags, tag]);
    }
  };

  const handleToggleMealAvailability = async (meal: MealItem) => {
    triggerHaptic();
    await updateMeal(meal.id, { is_available: !meal.is_available });
  };

  const handleSaveMeal = async () => {
    triggerHaptic();
    if (!mealName.trim()) {
      Alert.alert('Missing Name', 'Please enter a meal name.');
      return;
    }
    const priceNum = parseFloat(mealPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid price in ₹.');
      return;
    }

    const payload = {
      name: mealName.trim(),
      price: priceNum,
      calories: parseInt(mealCalories, 10) || 400,
      prep_time_min: parseInt(mealPrepTime, 10) || 25,
      image_url: mealPhotoUrl.trim() || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
      is_veg: mealIsVeg,
      diet_tags: mealTags,
      description: mealDescription.trim() || 'Freshly prepared home cooked dish.',
      cook_id: profile?.id || 'cook_sunita',
      cook_name: profile?.full_name || 'Sunita Rao',
      is_available: true,
      ingredients: ['Cold-pressed oil', 'Farm-fresh vegetables', 'Pure spices'],
    };

    if (editingMealId) {
      await updateMeal(editingMealId, payload);
      Alert.alert('Success', 'Meal updated successfully!');
    } else {
      await addMeal(payload);
      Alert.alert('Success', 'Meal added to your live menu!');
    }

    setIsMealModalVisible(false);
  };

  const handleSwitchToCustomer = async () => {
    triggerHaptic();
    await selectRole('customer');
  };

  const incomingOrders = orders;
  const activeOrdersCount = incomingOrders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  ).length;
  const todayEarnings = incomingOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, curr) => acc + (curr.total || 0), 0);

  const newOrderStyle = useAnimatedStyle(() => ({
    transform: [{ scale: newOrderPulse.value }],
  }));

  return (
    <View style={styles.container}>
      {/* 1. Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.kitchenTitle}>{profile?.full_name || 'Sunita Rao'}'s Kitchen</Text>
          <View style={styles.verifiedRow}>
            <Ionicons name="shield-checkmark" size={13} color={tokens.leafGreen} />
            <Text style={styles.verifiedText}>FSSAI Registered Home Chef</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.customerSwitchBtn}
          onPress={handleSwitchToCustomer}
          activeOpacity={0.8}
        >
          <Ionicons name="swap-horizontal" size={15} color={tokens.deepGreen} />
          <Text style={styles.customerSwitchText}>Customer</Text>
        </TouchableOpacity>
      </View>

      {/* 2. Verification Status Banner */}
      <View style={styles.verificationBanner}>
        <Ionicons name="checkmark-done-circle" size={18} color={tokens.leafGreen} />
        <Text style={styles.verificationBannerText}>
          Kitchen Audit: Passed • Zero Palm Oil & Fresh Ingredients Verified
        </Text>
      </View>

      {/* 3. Today's Dashboard: Orders & Earnings Card */}
      <Animated.View style={[styles.dashboardCardWrapper, newOrderStyle]}>
        <Card style={styles.dashboardCard} padding="md">
          <View style={styles.dashCol}>
            <Text style={styles.dashLabel}>Today's Orders</Text>
            <Text style={styles.dashVal}>{incomingOrders.length}</Text>
            <Text style={styles.dashSub}>{activeOrdersCount} in progress</Text>
          </View>
          <View style={styles.dashDivider} />
          <View style={styles.dashCol}>
            <Text style={styles.dashLabel}>Total Revenue</Text>
            <Text style={[styles.dashVal, { color: tokens.deepGreen }]}>₹{todayEarnings}</Text>
            <Text style={styles.dashSub}>Direct payout</Text>
          </View>
          <View style={styles.dashDivider} />
          <View style={styles.dashCol}>
            <Text style={styles.dashLabel}>Kitchen Status</Text>
            <View style={styles.statusSwitchRow}>
              <Switch
                value={isKitchenOpen}
                onValueChange={(val) => {
                  triggerHaptic();
                  setIsKitchenOpen(val);
                }}
                trackColor={{ false: '#E8DFC8', true: tokens.freshMint }}
                thumbColor={isKitchenOpen ? tokens.leafGreen : '#FFFFFF'}
              />
            </View>
            <Text style={[styles.dashSub, { color: isKitchenOpen ? tokens.leafGreen : tokens.error }]}>
              {isKitchenOpen ? 'Open' : 'Closed'}
            </Text>
          </View>
        </Card>
      </Animated.View>

      {/* 4. Kitchen GPS Location Bar */}
      <Card style={styles.kitchenLocCard}>
        <View style={styles.kitchenLocInfo}>
          <Ionicons name="location" size={18} color={tokens.leafGreen} />
          <View style={{ flex: 1 }}>
            <Text style={styles.kitchenLocTitle}>Kitchen GPS Location</Text>
            <Text style={styles.kitchenLocText} numberOfLines={1}>
              {profile?.delivery_address || profile?.area_name || 'Indiranagar, Bengaluru'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.updateLocBtn}
          onPress={handleUpdateKitchenLocation}
          disabled={detectingLocation}
          activeOpacity={0.8}
        >
          {detectingLocation ? (
            <ActivityIndicator size="small" color={tokens.leafGreen} />
          ) : (
            <>
              <Ionicons name="locate" size={14} color={tokens.deepGreen} />
              <Text style={styles.updateLocBtnText}>Update GPS</Text>
            </>
          )}
        </TouchableOpacity>
      </Card>

      {/* 5. Navigation Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'orders' && styles.tabButtonActive]}
          onPress={() => {
            triggerHaptic();
            setActiveTab('orders');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="receipt-outline"
            size={18}
            color={activeTab === 'orders' ? tokens.deepGreen : tokens.muted}
          />
          <Text
            style={[styles.tabButtonText, activeTab === 'orders' && styles.tabButtonTextActive]}
          >
            Live Orders ({incomingOrders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'menu' && styles.tabButtonActive]}
          onPress={() => {
            triggerHaptic();
            setActiveTab('menu');
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="restaurant-outline"
            size={18}
            color={activeTab === 'menu' ? tokens.deepGreen : tokens.muted}
          />
          <Text
            style={[styles.tabButtonText, activeTab === 'menu' && styles.tabButtonTextActive]}
          >
            My Meals ({meals.length})
          </Text>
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
        {activeTab === 'orders' ? (
          /* TAB 1: INCOMING ORDERS WITH LARGE ACTION BUTTONS (44px min tap targets) */
          <View>
            {incomingOrders.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={40} color={tokens.leafGreen} />
                <Text style={styles.emptyTitle}>No orders waiting</Text>
                <Text style={styles.emptySub}>
                  Orders placed by neighbors will appear here with instant Accept, Preparing, and Ready buttons.
                </Text>
              </Card>
            ) : (
              incomingOrders.map((order, idx) => {
                const isPlaced = order.status === 'placed';
                const isAccepted = order.status === 'accepted';
                const isPreparing = order.status === 'preparing';
                const isReady = order.status === 'ready';
                const isDelivered = order.status === 'delivered';

                return (
                  <Animated.View
                    key={order.id}
                    entering={FadeInDown.delay(Math.min(idx * 50, 200)).duration(200)}
                  >
                    <Card style={styles.orderCard}>
                      <View style={styles.orderCardHeader}>
                        <View>
                          <Text style={styles.orderCardId}>Order #{order.id}</Text>
                          <Text style={styles.orderCardTime}>{new Date(order.created_at).toLocaleTimeString()}</Text>
                        </View>
                        <Badge variant="status" status={order.status} />
                      </View>

                      {/* Customer Address */}
                      <View style={styles.addressSection}>
                        <Ionicons name="location-outline" size={14} color={tokens.muted} />
                        <Text style={styles.addressText} numberOfLines={2}>
                          {order.delivery_address}
                        </Text>
                      </View>

                      {/* Delivery Partner Assigned Banner */}
                      {(order.delivery_partner_id || order.status === 'picked_up' || order.status === 'delivered') && (
                        <View style={styles.partnerBanner}>
                          <Ionicons
                            name={order.delivery_partner?.vehicle === 'Cycle' ? 'bicycle' : 'speedometer'}
                            size={18}
                            color={tokens.leafGreen}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.partnerBannerTitle}>
                              Delivery Partner: <Text style={styles.partnerBannerBold}>{order.delivery_partner?.full_name || 'Ramesh Kumar'}</Text> ({order.delivery_partner?.vehicle || 'Bike'})
                            </Text>
                            <Text style={styles.partnerBannerSub}>
                              {order.status === 'picked_up'
                                ? 'Picked up from your kitchen • En route to customer'
                                : order.status === 'delivered'
                                ? 'Delivered safely to customer'
                                : 'Order claimed • Partner is arriving for pickup'}
                            </Text>
                          </View>
                        </View>
                      )}

                      {/* Items */}
                      <View style={styles.itemsSection}>
                        {(order.order_items || []).map((it, i) => (
                          <View key={i} style={styles.itemRow}>
                            <Text style={styles.itemQty}>{it.qty}×</Text>
                            <Text style={styles.itemName}>{it.name}</Text>
                            <Text style={styles.itemPrice}>₹{it.price * it.qty}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Total & Payment */}
                      <View style={styles.orderTotalRow}>
                        <Text style={styles.paymentMethodText}>
                          Payment: {order.payment_method || 'Cash on Delivery'}
                        </Text>
                        <Text style={styles.orderTotalAmount}>₹{order.total}</Text>
                      </View>

                      {/* LARGE ACTION BUTTONS (44px min touch target) */}
                      <View style={styles.actionButtonsRow}>
                        {isPlaced && (
                          <Button
                            title="Accept Order"
                            variant="primary"
                            size="md"
                            icon="checkmark-circle-outline"
                            onPress={() => {
                              triggerHaptic();
                              updateOrderStatus(order.id, 'accepted');
                            }}
                            style={{ flex: 1, minHeight: 48 }}
                          />
                        )}

                        {isAccepted && (
                          <Button
                            title="Start Preparing"
                            variant="saffron"
                            size="md"
                            icon="flame-outline"
                            onPress={() => {
                              triggerHaptic();
                              updateOrderStatus(order.id, 'preparing');
                            }}
                            style={{ flex: 1, minHeight: 48 }}
                          />
                        )}

                        {isPreparing && (
                          <Button
                            title="Mark as Ready"
                            variant="primary"
                            size="md"
                            icon="bicycle-outline"
                            onPress={() => {
                              triggerHaptic();
                              updateOrderStatus(order.id, 'ready');
                            }}
                            style={{ flex: 1, minHeight: 48 }}
                          />
                        )}

                        {isReady && (
                          <Button
                            title="Mark as Delivered"
                            variant="secondary"
                            size="md"
                            icon="checkmark-done"
                            onPress={() => {
                              triggerHaptic();
                              updateOrderStatus(order.id, 'delivered');
                            }}
                            style={{ flex: 1, minHeight: 48 }}
                          />
                        )}

                        {isDelivered && (
                          <View style={styles.completedBadge}>
                            <Ionicons name="checkmark-circle" size={16} color={tokens.leafGreen} />
                            <Text style={styles.completedText}>Order Fulfilled</Text>
                          </View>
                        )}
                      </View>
                    </Card>
                  </Animated.View>
                );
              })
            )}
          </View>
        ) : (
          /* TAB 2: MY MEALS WITH AVAILABILITY TOGGLE */
          <View>
            <Button
              title="Add New Fresh Meal"
              variant="primary"
              size="md"
              icon="add-circle"
              onPress={handleOpenAddModal}
              style={styles.addNewMealBtn}
            />

            {meals.map((meal) => (
              <Card key={meal.id} style={styles.mealEditCard}>
                <Image source={{ uri: meal.image_url }} style={styles.mealThumb} />
                <View style={styles.mealEditInfo}>
                  <View style={styles.mealTitleRow}>
                    <Badge variant={meal.is_veg ? 'veg' : 'nonVeg'} size="sm" />
                    <Text style={styles.mealNameText} numberOfLines={1}>{meal.name}</Text>
                  </View>

                  <Text style={styles.mealPriceText}>
                    ₹{meal.price} • {meal.calories} kcal • {meal.prep_time_min} mins
                  </Text>

                  {/* Availability Toggle */}
                  <View style={styles.availabilityRow}>
                    <Text style={styles.availabilityLabel}>
                      {meal.is_available ? 'Serving Today' : 'Sold Out'}
                    </Text>
                    <Switch
                      value={meal.is_available}
                      onValueChange={() => handleToggleMealAvailability(meal)}
                      trackColor={{ false: '#E8DFC8', true: tokens.freshMint }}
                      thumbColor={meal.is_available ? tokens.leafGreen : '#FFFFFF'}
                    />
                  </View>
                </View>

                {/* Edit Button */}
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => handleOpenEditModal(meal)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="pencil" size={15} color={tokens.deepGreen} />
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* 6. Add / Edit Meal Modal */}
      <Modal
        visible={isMealModalVisible}
        animationType="slide"
        onRequestClose={() => setIsMealModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setIsMealModalVisible(false);
              }}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={22} color={tokens.text} />
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>
              {editingMealId ? 'Edit Meal' : 'Add New Home Meal'}
            </Text>
            <TouchableOpacity onPress={handleSaveMeal} style={styles.modalSaveBtn}>
              <Text style={styles.modalSaveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalForm} contentContainerStyle={{ paddingBottom: 40 }}>
            <Text style={styles.fieldLabel}>Meal Name *</Text>
            <TextInput
              style={styles.inputField}
              placeholder="e.g. Gujarati Moong Khichdi & Kadhi"
              placeholderTextColor={tokens.muted}
              value={mealName}
              onChangeText={setMealName}
            />

            <View style={styles.formRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Price (₹) *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. 160"
                  placeholderTextColor={tokens.muted}
                  keyboardType="numeric"
                  value={mealPrice}
                  onChangeText={setMealPrice}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Calories (kcal)</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. 420"
                  placeholderTextColor={tokens.muted}
                  keyboardType="numeric"
                  value={mealCalories}
                  onChangeText={setMealCalories}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Prep Time (Minutes)</Text>
            <TextInput
              style={styles.inputField}
              placeholder="e.g. 30"
              placeholderTextColor={tokens.muted}
              keyboardType="numeric"
              value={mealPrepTime}
              onChangeText={setMealPrepTime}
            />

            <Text style={styles.fieldLabel}>Photo URL</Text>
            <TextInput
              style={styles.inputField}
              placeholder="https://..."
              placeholderTextColor={tokens.muted}
              value={mealPhotoUrl}
              onChangeText={setMealPhotoUrl}
            />

            <View style={styles.vegSwitchRow}>
              <View>
                <Text style={styles.fieldLabelBold}>Vegetarian Dish</Text>
                <Text style={styles.fieldSub}>Green mark for customers</Text>
              </View>
              <Switch
                value={mealIsVeg}
                onValueChange={(val) => {
                  triggerHaptic();
                  setMealIsVeg(val);
                }}
                trackColor={{ false: '#E8DFC8', true: tokens.freshMint }}
                thumbColor={mealIsVeg ? tokens.leafGreen : '#FFFFFF'}
              />
            </View>

            <Text style={styles.fieldLabel}>Dietary Filter Tags</Text>
            <View style={styles.tagsWrap}>
              {AVAILABLE_TAGS.map((tag) => {
                const isSelected = mealTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tagSelectPill, isSelected && styles.tagSelectPillActive]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text
                      style={[
                        styles.tagSelectText,
                        isSelected && styles.tagSelectTextActive,
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Description & Speciality</Text>
            <TextInput
              style={[styles.inputField, styles.textArea]}
              placeholder="Describe cold-pressed oil, unpolished grains, farm spices, etc."
              placeholderTextColor={tokens.muted}
              multiline
              numberOfLines={4}
              value={mealDescription}
              onChangeText={setMealDescription}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.warmCream,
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
  headerLeft: {
    flex: 1,
    marginRight: 10,
  },
  kitchenTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    color: tokens.text,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  verifiedText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.leafGreen,
  },
  customerSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
    gap: 6,
    minHeight: 44,
  },
  customerSwitchText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#C6F6D5',
  },
  verificationBannerText: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.deepGreen,
    flex: 1,
  },
  dashboardCardWrapper: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  dashboardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
  },
  dashCol: {
    flex: 1,
    alignItems: 'center',
  },
  dashLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.muted,
  },
  dashVal: {
    fontFamily: fontFamilies.bold,
    fontSize: 19,
    color: tokens.text,
    marginTop: 2,
  },
  dashSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: tokens.muted,
    marginTop: 1,
  },
  statusSwitchRow: {
    marginTop: 2,
  },
  dashDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#F1E9D6',
  },
  kitchenLocCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    gap: 8,
  },
  kitchenLocInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  kitchenLocTitle: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.text,
  },
  kitchenLocText: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  updateLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    minHeight: 44,
  },
  updateLocBtnText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.deepGreen,
  },
  partnerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: tokens.freshMint,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginVertical: 8,
  },
  partnerBannerTitle: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.text,
  },
  partnerBannerBold: {
    fontFamily: fontFamilies.bold,
    color: tokens.deepGreen,
  },
  partnerBannerSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    gap: 10,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: tokens.surface,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    gap: 6,
    minHeight: 44,
  },
  tabButtonActive: {
    backgroundColor: tokens.freshMint,
    borderColor: tokens.leafGreen,
  },
  tabButtonText: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    color: tokens.muted,
  },
  tabButtonTextActive: {
    fontFamily: fontFamilies.bold,
    color: tokens.deepGreen,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.xl,
  },
  emptyTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.text,
    marginTop: 10,
  },
  emptySub: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  orderCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderCardId: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  orderCardTime: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  addressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
    backgroundColor: '#FAF7EE',
    padding: 8,
    borderRadius: borderRadius.md,
  },
  addressText: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    flex: 1,
  },
  itemsSection: {
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  itemQty: {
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
  orderTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    marginBottom: 12,
  },
  paymentMethodText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
  },
  orderTotalAmount: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.text,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  completedText: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.leafGreen,
  },
  addNewMealBtn: {
    marginBottom: spacing.md,
    minHeight: 48,
  },
  mealEditCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: 12,
  },
  mealThumb: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
    backgroundColor: '#FAF7EE',
  },
  mealEditInfo: {
    flex: 1,
  },
  mealTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mealNameText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    color: tokens.text,
    flex: 1,
  },
  mealPriceText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  availabilityLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.muted,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    backgroundColor: tokens.freshMint,
    minHeight: 44,
  },
  editText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: tokens.warmCream,
  },
  modalHeader: {
    paddingTop: Platform.OS === 'ios' ? 54 : 24,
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
  modalCloseBtn: {
    padding: 6,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: tokens.text,
  },
  modalSaveBtn: {
    backgroundColor: tokens.leafGreen,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.bold,
    fontSize: 13,
  },
  modalForm: {
    padding: spacing.md,
  },
  fieldLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
    marginBottom: 6,
  },
  fieldLabelBold: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
  },
  fieldSub: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
  },
  inputField: {
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    color: tokens.text,
    marginBottom: spacing.md,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  vegSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: tokens.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#F1E9D6',
    marginBottom: spacing.md,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  tagSelectPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: tokens.surface,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    minHeight: 36,
    justifyContent: 'center',
  },
  tagSelectPillActive: {
    backgroundColor: tokens.leafGreen,
    borderColor: tokens.leafGreen,
  },
  tagSelectText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.muted,
  },
  tagSelectTextActive: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.bold,
  },
});
