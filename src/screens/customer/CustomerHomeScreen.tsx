import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Platform,
  RefreshControl,
} from 'react-native';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';
import { useMeals } from '../../context/MealContext';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { useOrders } from '../../context/OrderContext';
import { MealCard } from '../../components/MealCard';
import { DietChips } from '../../components/DietChips';
import { StickyCartBar } from '../../components/StickyCartBar';
import { MealCardSkeleton } from '../../components/SkeletonLoader';
import { EmptyState } from '../../components/EmptyState';
import { CookConflictModal } from '../../components/CookConflictModal';
import { LocationPermissionModal } from '../../components/LocationPermissionModal';
import { ManualAddressModal } from '../../components/ManualAddressModal';
import { NearbyCooksCarousel } from '../../components/NearbyCooksCarousel';
import { RoundCategoryIcons } from '../../components/RoundCategoryIcons';
import { FilterBottomSheet, FilterCriteria } from '../../components/FilterBottomSheet';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { DietCategory, MealItem } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { triggerHaptic } from '../../utils/animation';

const ROTATING_PLACEHOLDERS = [
  'Search healthy home thalis...',
  'Search foxtail millet khichdi...',
  'Search high-protein paneer bowls...',
  'Search low-oil phulkas & dal...',
  'Search diabetic-friendly meals...',
];

export const CustomerHomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { profile } = useAuth();
  const { orders } = useOrders();
  const { meals, nearbyCooks, isLoading, refreshMeals } = useMeals();
  const { areaName, city, formattedAddress, openManualModal } = useLocation();

  const [selectedDiet, setSelectedDiet] = useState<DietCategory>('All');
  const [isVegOnly, setIsVegOnly] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCookId, setSelectedCookId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [filterModalVisible, setFilterModalVisible] = useState<boolean>(false);

  // Rotating placeholder state
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  // Filter & sort bottom sheet criteria
  const [filters, setFilters] = useState<FilterCriteria>({
    dietTags: [],
    maxPrice: undefined,
    minRating: undefined,
    sortBy: 'distance',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshMeals();
    setRefreshing(false);
  };

  // Filtered & sorted meals
  const filteredMeals = useMemo(() => {
    let result = meals.filter((meal) => {
      // Cook filter from Nearby Carousel
      if (selectedCookId && meal.cook_id !== selectedCookId) {
        return false;
      }

      // Veg only check
      if (isVegOnly && !meal.is_veg) {
        return false;
      }

      // Diet category chip / round icon filter
      if (selectedDiet !== 'All') {
        const hasTag = meal.diet_tags?.some(
          (t) => t.toLowerCase() === selectedDiet.toLowerCase()
        );
        if (!hasTag) return false;
      }

      // Filter sheet diet tags
      if (filters.dietTags.length > 0) {
        const matchesAnyTag = filters.dietTags.some((tag) =>
          meal.diet_tags?.some((t) => t.toLowerCase() === tag.toLowerCase())
        );
        if (!matchesAnyTag) return false;
      }

      // Filter sheet max price
      if (filters.maxPrice && meal.price > filters.maxPrice) {
        return false;
      }

      // Filter sheet min rating
      if (filters.minRating && (meal.cook_rating || 0) < filters.minRating) {
        return false;
      }

      // Search query check
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        const matchesName = meal.name.toLowerCase().includes(q);
        const matchesCook = meal.cook_name.toLowerCase().includes(q);
        const matchesDesc = meal.description.toLowerCase().includes(q);
        const matchesTag = meal.diet_tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchesName && !matchesCook && !matchesDesc && !matchesTag) {
          return false;
        }
      }

      return true;
    });

    // Sorting
    if (filters.sortBy === 'price_low') {
      result.sort((a, b) => a.price - b.price);
    } else if (filters.sortBy === 'calories_low') {
      result.sort((a, b) => a.calories - b.calories);
    } else if (filters.sortBy === 'rating') {
      result.sort((a, b) => (b.cook_rating || 0) - (a.cook_rating || 0));
    } else {
      // distance default
      result.sort((a, b) => (a.distance_km || 99) - (b.distance_km || 99));
    }

    return result;
  }, [meals, selectedCookId, selectedDiet, isVegOnly, searchQuery, filters]);

  // Top rated meals subset
  const topRatedMeals = useMemo(() => {
    return [...meals]
      .filter((m) => (m.cook_rating || 0) >= 4.5)
      .slice(0, 4);
  }, [meals]);

  // Order again meals (from past orders if any, or healthy pantry favorites)
  const orderAgainMeals = useMemo(() => {
    const pastMealNames = new Set(
      orders.flatMap((o) => (o.order_items || []).map((i) => i.name))
    );
    const past = meals.filter((m) => pastMealNames.has(m.name));
    return past.length > 0 ? past.slice(0, 3) : meals.slice(0, 2);
  }, [meals, orders]);

  return (
    <View style={styles.container}>
      {/* 1. Top Bar: Detected location + Avatar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.locationContainer}
          onPress={() => {
            triggerHaptic();
            openManualModal();
          }}
          activeOpacity={0.7}
        >
          <View style={styles.locationLabelRow}>
            <Ionicons name="location-sharp" size={18} color={tokens.leafGreen} />
            <Text style={styles.locationTitle}>{areaName || 'Indiranagar'}</Text>
            <Ionicons name="chevron-down" size={14} color={tokens.leafGreen} />
          </View>
          <Text style={styles.locationSubtitle} numberOfLines={1}>
            {formattedAddress || `${areaName || 'Indiranagar'}, ${city || 'Bengaluru'}`}
          </Text>
        </TouchableOpacity>

        {/* User Avatar */}
        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => {
            triggerHaptic();
            navigation.navigate('Profile');
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.avatarInitial}>
            {profile?.full_name?.charAt(0) || 'A'}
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
        {/* 2. Search Bar with Rotating Placeholder + Filter Button */}
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={tokens.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
              placeholderTextColor={tokens.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  triggerHaptic();
                  setSearchQuery('');
                }}
                style={styles.searchClearBtn}
              >
                <Ionicons name="close-circle" size={18} color={tokens.muted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Sheet Button */}
          <TouchableOpacity
            style={[
              styles.filterButton,
              Boolean(filters.dietTags.length > 0 || filters.maxPrice || filters.minRating) && styles.filterButtonActive,
            ]}
            onPress={() => {
              triggerHaptic();
              setFilterModalVisible(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={
                Boolean(filters.dietTags.length > 0 || filters.maxPrice || filters.minRating)
                  ? '#FFFFFF'
                  : tokens.deepGreen
              }
            />
          </TouchableOpacity>
        </View>

        {/* 3. Round Category Icons */}
        <RoundCategoryIcons
          selectedCategory={selectedDiet}
          onSelectCategory={(cat) => setSelectedDiet(cat as DietCategory)}
        />

        {/* 4. Quality Guarantee Strip */}
        <View style={styles.promiseBanner}>
          <View style={styles.promiseItem}>
            <Ionicons name="checkmark-circle" size={14} color={tokens.leafGreen} />
            <Text style={styles.promiseText}>Zero Palm Oil</Text>
          </View>
          <View style={styles.promiseDot} />
          <View style={styles.promiseItem}>
            <Ionicons name="checkmark-circle" size={14} color={tokens.leafGreen} />
            <Text style={styles.promiseText}>0 Preservatives</Text>
          </View>
          <View style={styles.promiseDot} />
          <View style={styles.promiseItem}>
            <Ionicons name="shield-checkmark" size={14} color={tokens.leafGreen} />
            <Text style={styles.promiseText}>FSSAI Verified</Text>
          </View>
        </View>

        {/* 5. Section: "Nearby cooks" (horizontal, verified badge) */}
        <NearbyCooksCarousel
          cooks={nearbyCooks}
          selectedCookId={selectedCookId}
          onSelectCook={setSelectedCookId}
        />

        {/* 6. Veg-only toggle & Diet Chips Bar */}
        <View style={styles.filterSection}>
          <View style={styles.filterHeaderRow}>
            <SectionHeader
              title="Diet Filters"
              accent="green"
              style={{ marginVertical: 0, paddingHorizontal: 0 }}
            />
            {/* Veg Only Toggle */}
            <View style={styles.vegToggleRow}>
              <Badge variant="veg" />
              <Text style={styles.vegToggleLabel}>Veg Only</Text>
              <Switch
                value={isVegOnly}
                onValueChange={(val) => {
                  triggerHaptic();
                  setIsVegOnly(val);
                }}
                trackColor={{ false: '#E8DFC8', true: tokens.freshMint }}
                thumbColor={isVegOnly ? tokens.leafGreen : '#FFFFFF'}
              />
            </View>
          </View>

          {/* Horizontal Diet Filter Chips */}
          <DietChips
            selected={selectedDiet}
            onSelect={(cat) => setSelectedDiet(cat)}
          />
        </View>

        {/* 7. Section: "Order again" (if present and not searching) */}
        {orderAgainMeals.length > 0 && searchQuery.trim().length === 0 && selectedDiet === 'All' && (
          <View style={styles.orderAgainSection}>
            <SectionHeader
              title="Order Again"
              subtitle="Home-cooked comforts you loved"
              accent="green"
              style={{ marginHorizontal: spacing.md }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalMealRow}>
              {orderAgainMeals.map((meal) => (
                <TouchableOpacity
                  key={meal.id}
                  style={styles.orderAgainCard}
                  onPress={() => {
                    triggerHaptic();
                    navigation.navigate('MealDetail', { meal });
                  }}
                  activeOpacity={0.85}
                >
                  <Card padding="none" style={styles.orderAgainInner}>
                    <View style={styles.orderAgainImgWrapper}>
                      <Badge variant={meal.is_veg ? 'veg' : 'nonVeg'} style={styles.orderAgainVegBadge} />
                      <Text style={styles.orderAgainPrice}>₹{meal.price}</Text>
                    </View>
                    <View style={styles.orderAgainInfo}>
                      <Text style={styles.orderAgainName} numberOfLines={1}>{meal.name}</Text>
                      <Text style={styles.orderAgainCook} numberOfLines={1}>{meal.cook_name}</Text>
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* 8. Main Meals Section Header */}
        <SectionHeader
          title={
            selectedCookId
              ? `Meals from ${nearbyCooks.find((c) => c.cook_id === selectedCookId)?.cook_name || 'Home Cook'}`
              : selectedDiet === 'All'
              ? `Healthy Meals Near ${areaName || 'You'}`
              : `${selectedDiet} Specials`
          }
          subtitle="Prepared fresh to order with pure ingredients"
          accent="saffron"
          style={{ marginHorizontal: spacing.md, marginTop: spacing.sm }}
          rightComponent={
            <Badge
              label={`${filteredMeals.length} available`}
              variant="mint"
              size="sm"
            />
          }
        />

        {/* 9. Meals List with Staggered Fade-in / Loading Skeletons */}
        {isLoading ? (
          <View style={{ marginHorizontal: spacing.md }}>
            <MealCardSkeleton />
            <MealCardSkeleton />
          </View>
        ) : filteredMeals.length === 0 ? (
          <EmptyState
            icon="nutrition-outline"
            title="No meals match this filter"
            subtitle="Try clearing your search or switching dietary preferences to discover other nearby kitchens."
            actionLabel="Reset Filters"
            onAction={() => {
              triggerHaptic();
              setSelectedDiet('All');
              setIsVegOnly(false);
              setSearchQuery('');
              setSelectedCookId(null);
              setFilters({
                dietTags: [],
                maxPrice: undefined,
                minRating: undefined,
                sortBy: 'distance',
              });
            }}
          />
        ) : (
          filteredMeals.map((meal, index) => (
            <Animated.View
              key={meal.id}
              entering={FadeInDown.delay(Math.min(index * 60, 300)).duration(240)}
            >
              <MealCard
                meal={meal}
                onPress={() => navigation.navigate('MealDetail', { meal })}
              />
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={(newFilters) => setFilters(newFilters)}
        currentFilters={filters}
      />

      {/* Sticky Cart View Bar */}
      <StickyCartBar onPress={() => navigation.navigate('Cart')} />

      {/* Location / Cook Conflict Modals */}
      <CookConflictModal />
      <LocationPermissionModal />
      <ManualAddressModal />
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
    paddingBottom: 12,
    backgroundColor: tokens.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.soft,
  },
  locationContainer: {
    flex: 1,
    marginRight: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  locationLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.text,
  },
  locationSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 1,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: tokens.leafGreen,
  },
  avatarInitial: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: tokens.deepGreen,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    gap: 8,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    color: tokens.text,
  },
  searchClearBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: tokens.surface,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: tokens.leafGreen,
    borderColor: tokens.leafGreen,
  },
  promiseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.freshMint,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    gap: 8,
  },
  promiseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  promiseText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.deepGreen,
  },
  promiseDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: tokens.leafGreen,
  },
  filterSection: {
    backgroundColor: tokens.surface,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: '#F1E9D6',
  },
  filterHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  vegToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vegToggleLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.text,
  },
  orderAgainSection: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  horizontalMealRow: {
    paddingHorizontal: spacing.md,
    gap: 12,
  },
  orderAgainCard: {
    width: 170,
  },
  orderAgainInner: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: tokens.surface,
    borderWidth: 1,
    borderColor: '#F1E9D6',
  },
  orderAgainImgWrapper: {
    height: 70,
    backgroundColor: tokens.freshMint,
    padding: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderAgainVegBadge: {
    backgroundColor: '#FFFFFF',
  },
  orderAgainPrice: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.deepGreen,
  },
  orderAgainInfo: {
    padding: 8,
  },
  orderAgainName: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.text,
  },
  orderAgainCook: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 2,
  },
});
