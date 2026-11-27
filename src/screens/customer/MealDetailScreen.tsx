import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
} from 'react-native-reanimated';
import { MealItem } from '../../types';
import { useCart } from '../../context/CartContext';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CookConflictModal } from '../../components/CookConflictModal';
import { formatDistance } from '../../utils/distance';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HEADER_HEIGHT = 280;

const SAMPLE_REVIEWS = [
  {
    id: 'r1',
    author: 'Pooja K.',
    rating: 5.0,
    time: 'Yesterday',
    text: 'Authentic taste of home! The phulkas were tender and hot, dal felt pure with zero excess oil.',
  },
  {
    id: 'r2',
    author: 'Vikram S.',
    rating: 5.0,
    time: '2 days ago',
    text: 'Diabetic-friendly and very light on the stomach. Feels like grandma cooked it herself.',
  },
];

export const MealDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const meal: MealItem = route.params?.meal;

  const { getItemQuantity, addToCart, updateQuantity } = useCart();
  const reduceMotion = useReduceMotion();

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerImageAnimatedStyle = useAnimatedStyle(() => {
    if (reduceMotion) return {};
    const scale = interpolate(
      scrollY.value,
      [-100, 0],
      [1.3, 1],
      'clamp'
    );
    const translateY = interpolate(
      scrollY.value,
      [0, HEADER_HEIGHT],
      [0, HEADER_HEIGHT * 0.45],
      'clamp'
    );
    return {
      transform: [{ translateY }, { scale }],
    };
  });

  if (!meal) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Meal not found</Text>
        <Button
          title="Go Back"
          variant="primary"
          onPress={() => navigation.goBack()}
        />
      </View>
    );
  }

  const quantity = getItemQuantity(meal.id);

  const handleAdd = () => {
    triggerHaptic();
    addToCart(meal);
  };

  const handleIncrement = () => {
    triggerHaptic();
    addToCart(meal);
  };

  const handleDecrement = () => {
    triggerHaptic();
    updateQuantity(meal.id, quantity - 1);
  };

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        {/* 1. Parallax Hero Image Container */}
        <View style={styles.heroImageContainer}>
          <Animated.Image
            source={{ uri: meal.image_url }}
            style={[styles.heroImage, headerImageAnimatedStyle]}
            resizeMode="cover"
          />

          {/* Navigation Bar Over Image */}
          <View style={styles.navBarOverlay}>
            <TouchableOpacity
              style={styles.circleButton}
              onPress={() => {
                triggerHaptic();
                navigation.goBack();
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color={tokens.text} />
            </TouchableOpacity>

            <View style={styles.vegTagCircle}>
              <Badge variant={meal.is_veg ? 'veg' : 'nonVeg'} />
            </View>
          </View>

          {/* Verified Quality Ribbon */}
          <View style={styles.imageBottomBanner}>
            <Ionicons name="shield-checkmark" size={15} color="#FFFFFF" />
            <Text style={styles.imageBottomBannerText}>100% Home Kitchen • Zero Palm Oil</Text>
          </View>
        </View>

        {/* 2. Main Title & Quick Stats */}
        <View style={styles.body}>
          <Text style={styles.mealTitle}>{meal.name}</Text>
          <Text style={styles.mealDescription}>{meal.description}</Text>

          {/* Nutrition & Prep Metric Grid */}
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Ionicons name="flame" size={20} color={tokens.saffron} />
              <Text style={styles.statBoxVal}>{meal.calories} kcal</Text>
              <Text style={styles.statBoxLbl}>Nutrition</Text>
            </View>

            <View style={styles.statBox}>
              <Ionicons name="time-outline" size={20} color={tokens.leafGreen} />
              <Text style={styles.statBoxVal}>{meal.prep_time_min} mins</Text>
              <Text style={styles.statBoxLbl}>Fresh Prep</Text>
            </View>

            <View style={styles.statBox}>
              <Ionicons name="leaf-outline" size={20} color={tokens.deepGreen} />
              <Text style={styles.statBoxVal}>Cold-Pressed</Text>
              <Text style={styles.statBoxLbl}>Pure Oil</Text>
            </View>
          </View>

          {/* 3. Cook Story Card */}
          <Card style={styles.sectionCard} padding="md">
            <View style={styles.cookHeaderRow}>
              <View style={styles.cookAvatar}>
                <Text style={styles.cookAvatarInitial}>{meal.cook_name.charAt(0)}</Text>
              </View>
              <View style={styles.cookDetails}>
                <View style={styles.cookNameRow}>
                  <Text style={styles.cookNameText}>{meal.cook_name}</Text>
                  <Ionicons name="checkmark-circle" size={16} color={tokens.leafGreen} />
                </View>
                <Text style={styles.cookSubtitle}>
                  Verified Home Chef • {meal.cook_location || 'Indiranagar'}
                  {meal.distance_km !== undefined ? ` • 📍 ${formatDistance(meal.distance_km)}` : ''}
                </Text>
              </View>
              {meal.cook_rating && (
                <Badge
                  label={String(meal.cook_rating)}
                  variant="saffron"
                  icon="star"
                />
              )}
            </View>

            {/* Cook Story */}
            <View style={styles.storyContainer}>
              <Text style={styles.storyHeading}>Why I Cook This Recipe</Text>
              <Text style={styles.storyText}>
                {meal.cook_story ||
                  'I cook this dish the same way I prepare food for my own family: using authentic cold-pressed oils, hand-ground masalas, and fresh organic ingredients with no artificial flavor enhancers.'}
              </Text>
            </View>
          </Card>

          {/* 4. Home Ingredients & Health Chips */}
          <Card style={styles.sectionCard} padding="md">
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="nutrition" size={18} color={tokens.leafGreen} />
              <Text style={styles.sectionTitle}>Home Ingredients</Text>
            </View>
            <Text style={styles.ingredientsSubtitle}>
              Clean, unadulterated ingredients you would find in your mother's kitchen:
            </Text>

            <View style={styles.ingredientsPillsWrapper}>
              {(meal.ingredients || [
                'Whole Wheat Flour',
                'Organic Moong Dal',
                'Cold-Pressed Mustard Oil',
                'Farm Fresh Veggies',
                'Cumin & Turmeric',
                'Himalayan Rock Salt',
              ]).map((item, idx) => (
                <View key={idx} style={styles.ingredientPill}>
                  <Ionicons name="checkmark" size={13} color={tokens.leafGreen} />
                  <Text style={styles.ingredientPillText}>{item}</Text>
                </View>
              ))}
            </View>
          </Card>

          {/* 5. Diet & Health Tags */}
          <Card style={styles.sectionCard} padding="md">
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="pricetags" size={18} color={tokens.leafGreen} />
              <Text style={styles.sectionTitle}>Dietary Benefits</Text>
            </View>

            <View style={styles.tagsContainer}>
              {(meal.diet_tags || ['High Protein', 'Low Oil']).map((tag, idx) => (
                <Badge key={idx} label={tag} variant="mint" />
              ))}
              <Badge label="Preservative Free" variant="saffron" />
              <Badge label="Freshly Packed Dabba" variant="mint" />
            </View>
          </Card>

          {/* 6. Neighbor Reviews */}
          <Card style={styles.sectionCard} padding="md">
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="chatbubbles-outline" size={18} color={tokens.leafGreen} />
              <Text style={styles.sectionTitle}>Neighbor Reviews</Text>
            </View>

            {SAMPLE_REVIEWS.map((rev) => (
              <View key={rev.id} style={styles.reviewItem}>
                <View style={styles.reviewTopRow}>
                  <Text style={styles.reviewAuthor}>{rev.author}</Text>
                  <Badge label={`${rev.rating} ★`} variant="saffron" size="sm" />
                </View>
                <Text style={styles.reviewText}>"{rev.text}"</Text>
                <Text style={styles.reviewTime}>{rev.time}</Text>
              </View>
            ))}
          </Card>
        </View>
      </Animated.ScrollView>

      {/* Floating Bottom Action Bar (44px min tap targets) */}
      <View style={styles.bottomBar}>
        <View style={styles.priceInfo}>
          <Text style={styles.bottomPriceLabel}>Total Price</Text>
          <Text style={styles.bottomPriceValue}>₹{meal.price}</Text>
        </View>

        {quantity === 0 ? (
          <Button
            title="ADD TO CART"
            variant="primary"
            size="md"
            onPress={handleAdd}
            icon="cart"
            iconPosition="right"
            style={styles.ctaAddBtn}
          />
        ) : (
          <View style={styles.bottomStepper}>
            <TouchableOpacity
              style={styles.stepperActionBtn}
              onPress={handleDecrement}
              activeOpacity={0.7}
            >
              <Ionicons name="remove" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.stepperQuantityText}>{quantity}</Text>
            <TouchableOpacity
              style={styles.stepperActionBtn}
              onPress={handleIncrement}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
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
  scrollContent: {
    paddingBottom: 120,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: tokens.warmCream,
  },
  errorText: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    color: tokens.text,
    marginBottom: spacing.md,
  },
  heroImageContainer: {
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
    position: 'relative',
    backgroundColor: '#F3EFE6',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  navBarOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 36,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.soft,
  },
  vegTagCircle: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    padding: 6,
    borderRadius: 22,
    ...shadows.soft,
  },
  imageBottomBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 81, 50, 0.88)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  imageBottomBannerText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  body: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  mealTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    color: tokens.text,
    marginBottom: 4,
  },
  mealDescription: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: tokens.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1E9D6',
    ...shadows.soft,
  },
  statBoxVal: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: tokens.text,
    marginTop: 4,
  },
  statBoxLbl: {
    fontFamily: fontFamilies.medium,
    fontSize: 10,
    color: tokens.muted,
    marginTop: 1,
  },
  sectionCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  cookHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cookAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: tokens.leafGreen,
  },
  cookAvatarInitial: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: tokens.deepGreen,
  },
  cookDetails: {
    flex: 1,
  },
  cookNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cookNameText: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  cookSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 11,
    color: tokens.muted,
    marginTop: 1,
  },
  storyContainer: {
    marginTop: spacing.md,
    backgroundColor: '#FAF7EE',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: tokens.leafGreen,
  },
  storyHeading: {
    fontFamily: fontFamilies.bold,
    fontSize: 12,
    color: tokens.deepGreen,
    marginBottom: 4,
  },
  storyText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.text,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sectionTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 15,
    color: tokens.text,
  },
  ingredientsSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginBottom: spacing.sm,
  },
  ingredientsPillsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingredientPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  ingredientPillText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.deepGreen,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  reviewItem: {
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    paddingTop: 10,
    marginTop: 10,
  },
  reviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewAuthor: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.text,
  },
  reviewText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.textSecondary,
    lineHeight: 17,
  },
  reviewTime: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: tokens.muted,
    marginTop: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: tokens.surface,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    ...shadows.floating,
  },
  priceInfo: {
    marginRight: spacing.md,
  },
  bottomPriceLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.muted,
  },
  bottomPriceValue: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    color: tokens.deepGreen,
  },
  ctaAddBtn: {
    flex: 1,
    minHeight: 48,
  },
  bottomStepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: tokens.leafGreen,
    borderRadius: borderRadius.md,
    paddingHorizontal: 8,
    minHeight: 48, // 44px min tap target
    ...shadows.greenGlow,
  },
  stepperActionBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperQuantityText: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    color: '#FFFFFF',
  },
});
