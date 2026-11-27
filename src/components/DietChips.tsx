import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { DietCategory } from '../types';
import { Chip } from './ui/Chip';
import { spacing } from '../theme/spacing';

interface DietChipsProps {
  selected: DietCategory;
  onSelect: (category: DietCategory) => void;
}

const CATEGORIES: { label: DietCategory; emoji?: string }[] = [
  { label: 'All', emoji: '✨' },
  { label: 'High Protein', emoji: '💪' },
  { label: 'Low Oil', emoji: '🫒' },
  { label: 'Diabetic Friendly', emoji: '🥗' },
  { label: 'Vegan', emoji: '🌱' },
  { label: 'Millet', emoji: '🌾' },
];

export const DietChips: React.FC<DietChipsProps> = ({ selected, onSelect }) => {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {CATEGORIES.map((cat) => (
          <Chip
            key={cat.label}
            label={cat.label}
            emoji={cat.emoji}
            selected={selected === cat.label}
            onPress={() => onSelect(cat.label)}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xs,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
});
