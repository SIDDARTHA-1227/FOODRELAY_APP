import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Platform,
} from 'react-native';
import { tokens } from '../../theme/colors';
import { fontFamilies } from '../../theme/typography';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { useMeals } from '../../context/MealContext';
import { MealCard } from '../../components/MealCard';
import { DietChips } from '../../components/DietChips';
import { StickyCartBar } from '../../components/StickyCartBar';
import { EmptyState } from '../../components/EmptyState';
import { CookConflictModal } from '../../components/CookConflictModal';
import { DietCategory } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { triggerHaptic } from '../../utils/animation';

const POPULAR_TAGS = ['High Protein', 'Foxtail Millet', 'Khichdi', 'Low Oil', 'Ragi Mudde', 'Phulkas'];

export const SearchScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { meals } = useMeals();
  const [query, setQuery] = useState('');
  const [selectedDiet, setSelectedDiet] = useState<DietCategory>('All');
  const [isVegOnly, setIsVegOnly] = useState<boolean>(true);

  const filteredMeals = useMemo(() => {
    return meals.filter((meal) => {
      if (isVegOnly && !meal.is_veg) return false;

      if (selectedDiet !== 'All') {
        const hasDiet = meal.diet_tags?.some(
          (t) => t.toLowerCase() === selectedDiet.toLowerCase()
        );
        if (!hasDiet) return false;
      }

      if (query.trim().length > 0) {
        const q = query.toLowerCase();
        const matchesName = meal.name.toLowerCase().includes(q);
        const matchesCook = meal.cook_name.toLowerCase().includes(q);
        const matchesDesc = meal.description.toLowerCase().includes(q);
        const matchesTag = meal.diet_tags?.some((t) => t.toLowerCase().includes(q));
        const matchesIngredient = meal.ingredients?.some((ing) => ing.toLowerCase().includes(q));
        if (!matchesName && !matchesCook && !matchesDesc && !matchesTag && !matchesIngredient) {
          return false;
        }
      }

      return true;
    });
  }, [meals, query, selectedDiet, isVegOnly]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Search Healthy Meals</Text>
        <Text style={styles.headerSubtitle}>Discover verified home-cooked thalis, millets & bowls</Text>

        {/* Search Input Box */}
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={18} color={tokens.leafGreen} />
          <TextInput
            style={styles.input}
            placeholder="Search by meal, home cook, ingredients..."
            placeholderTextColor={tokens.muted}
            value={query}
            onChangeText={setQuery}
            autoFocus={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                triggerHaptic();
                setQuery('');
              }}
            >
              <Ionicons name="close-circle" size={18} color={tokens.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Popular Tags */}
        <View style={styles.popularTagsSection}>
          <Text style={styles.sectionLabel}>Popular Searches</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsScroll}>
            {POPULAR_TAGS.map((tag) => {
              const isActive = query.toLowerCase() === tag.toLowerCase();
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagPill, isActive && styles.tagPillActive]}
                  onPress={() => {
                    triggerHaptic();
                    setQuery(tag);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tagText, isActive && styles.tagTextActive]}>
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Diet Chips & Veg Filter */}
        <View style={styles.filterRow}>
          <DietChips selected={selectedDiet} onSelect={setSelectedDiet} />
        </View>

        <View style={styles.vegRow}>
          <View style={styles.vegIndicator}>
            <View style={styles.vegDot} />
          </View>
          <Text style={styles.vegLabel}>Veg Only Meals</Text>
          <Switch
            value={isVegOnly}
            onValueChange={(val) => {
              triggerHaptic();
              setIsVegOnly(val);
            }}
            trackColor={{ false: '#E8DFC8', true: tokens.mint }}
            thumbColor={isVegOnly ? tokens.leafGreen : '#FFFFFF'}
          />
        </View>

        {/* Results Count */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            Found {filteredMeals.length} {filteredMeals.length === 1 ? 'meal' : 'meals'}
          </Text>
        </View>

        {/* Meal Cards */}
        {filteredMeals.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="No healthy meals found"
            subtitle="Try different keywords like 'protein', 'khichdi', or clear active filters."
            actionLabel="Reset Search"
            onAction={() => {
              triggerHaptic();
              setQuery('');
              setSelectedDiet('All');
              setIsVegOnly(false);
            }}
          />
        ) : (
          filteredMeals.map((meal) => (
            <MealCard
              key={meal.id}
              meal={meal}
              onPress={() => navigation.navigate('MealDetail', { meal })}
            />
          ))
        )}
      </ScrollView>

      <StickyCartBar onPress={() => navigation.navigate('Cart')} />
      <CookConflictModal />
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
    ...shadows.soft,
  },
  headerTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    color: tokens.text,
  },
  headerSubtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.background,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    color: tokens.text,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  popularTagsSection: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sectionLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    color: tokens.muted,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tagsScroll: {
    gap: 8,
  },
  tagPill: {
    backgroundColor: tokens.surface,
    borderWidth: 1.2,
    borderColor: '#E8DFC8',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  tagPillActive: {
    backgroundColor: tokens.leafGreen,
    borderColor: tokens.leafGreen,
  },
  tagText: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    color: tokens.muted,
  },
  tagTextActive: {
    color: '#FFFFFF',
    fontFamily: fontFamilies.bold,
  },
  filterRow: {
    marginTop: spacing.xs,
  },
  vegRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginHorizontal: spacing.md,
    backgroundColor: tokens.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#F1E9D6',
    marginBottom: spacing.sm,
    ...shadows.soft,
  },
  vegIndicator: {
    width: 16,
    height: 16,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: tokens.leafGreen,
  },
  vegLabel: {
    flex: 1,
    marginLeft: 10,
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
  },
  resultsHeader: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  resultsCount: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.muted,
  },
});
