import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../theme/colors';
import { fontFamilies } from '../theme/typography';
import { borderRadius, shadows, spacing } from '../theme/spacing';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { triggerHaptic } from '../utils/animation';

export type SortOption = 'distance' | 'price_low' | 'calories_low' | 'rating';

export interface FilterCriteria {
  dietTags: string[];
  maxPrice?: number;
  minRating?: number;
  sortBy: SortOption;
}

interface FilterBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterCriteria) => void;
  currentFilters: FilterCriteria;
}

const DIET_OPTIONS = [
  'High Protein',
  'Low Oil',
  'Diabetic Friendly',
  'Vegan',
  'Millet',
  'Satvik',
];

const SORT_OPTIONS: { id: SortOption; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'distance', label: 'Nearest First', icon: 'navigate-outline' },
  { id: 'rating', label: 'Highest Rated', icon: 'star-outline' },
  { id: 'price_low', label: 'Price: Low to High', icon: 'cash-outline' },
  { id: 'calories_low', label: 'Calories: Low to High', icon: 'flame-outline' },
];

const PRICE_TIERS = [
  { label: 'Any Price', value: undefined },
  { label: 'Under ₹120', value: 120 },
  { label: 'Under ₹160', value: 160 },
  { label: 'Under ₹220', value: 220 },
];

const RATING_TIERS = [
  { label: 'All', value: undefined },
  { label: '4.0+ ★', value: 4.0 },
  { label: '4.5+ ★', value: 4.5 },
];

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  visible,
  onClose,
  onApply,
  currentFilters,
}) => {
  const [selectedTags, setSelectedTags] = useState<string[]>(currentFilters.dietTags);
  const [selectedPrice, setSelectedPrice] = useState<number | undefined>(currentFilters.maxPrice);
  const [selectedRating, setSelectedRating] = useState<number | undefined>(currentFilters.minRating);
  const [selectedSort, setSelectedSort] = useState<SortOption>(currentFilters.sortBy);

  const toggleTag = (tag: string) => {
    triggerHaptic();
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleReset = () => {
    triggerHaptic();
    setSelectedTags([]);
    setSelectedPrice(undefined);
    setSelectedRating(undefined);
    setSelectedSort('distance');
  };

  const handleApply = () => {
    triggerHaptic();
    onApply({
      dietTags: selectedTags,
      maxPrice: selectedPrice,
      minRating: selectedRating,
      sortBy: selectedSort,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Filter & Sort Meals</Text>
              <Text style={styles.subtitle}>Discover personalized home-cooked dishes</Text>
            </View>
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn} activeOpacity={0.7}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* 1. Sort By */}
            <Text style={styles.sectionHeading}>Sort Meals By</Text>
            <View style={styles.optionsWrap}>
              {SORT_OPTIONS.map((opt) => {
                const isActive = selectedSort === opt.id;
                return (
                  <Chip
                    key={opt.id}
                    label={opt.label}
                    selected={isActive}
                    onPress={() => {
                      triggerHaptic();
                      setSelectedSort(opt.id);
                    }}
                    icon={opt.icon}
                  />
                );
              })}
            </View>

            {/* 2. Diet & Health Tags */}
            <Text style={styles.sectionHeading}>Dietary Preferences</Text>
            <View style={styles.optionsWrap}>
              {DIET_OPTIONS.map((tag) => {
                const isActive = selectedTags.includes(tag);
                return (
                  <Chip
                    key={tag}
                    label={tag}
                    selected={isActive}
                    onPress={() => toggleTag(tag)}
                  />
                );
              })}
            </View>

            {/* 3. Price Filter */}
            <Text style={styles.sectionHeading}>Budget Range</Text>
            <View style={styles.optionsWrap}>
              {PRICE_TIERS.map((tier, idx) => {
                const isActive = selectedPrice === tier.value;
                return (
                  <Chip
                    key={idx}
                    label={tier.label}
                    selected={isActive}
                    onPress={() => {
                      triggerHaptic();
                      setSelectedPrice(tier.value);
                    }}
                  />
                );
              })}
            </View>

            {/* 4. Minimum Rating */}
            <Text style={styles.sectionHeading}>Home Cook Rating</Text>
            <View style={styles.optionsWrap}>
              {RATING_TIERS.map((tier, idx) => {
                const isActive = selectedRating === tier.value;
                return (
                  <Chip
                    key={idx}
                    label={tier.label}
                    selected={isActive}
                    onPress={() => {
                      triggerHaptic();
                      setSelectedRating(tier.value);
                    }}
                  />
                );
              })}
            </View>
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.footerRow}>
            <Button
              title="Close"
              variant="ghost"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button
              title="Apply Filters"
              variant="primary"
              onPress={handleApply}
              style={{ flex: 2 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: tokens.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '80%',
    paddingTop: spacing.md,
    ...shadows.floating,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E9D6',
  },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 18,
    color: tokens.text,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
  },
  resetBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  resetText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.error,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  sectionHeading: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: tokens.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#F1E9D6',
    backgroundColor: tokens.surface,
  },
});
