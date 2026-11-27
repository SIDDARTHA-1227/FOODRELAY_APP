import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../theme/colors';
import { fontFamilies } from '../theme/typography';
import { borderRadius, spacing } from '../theme/spacing';
import { triggerHaptic } from '../utils/animation';

export interface CategoryItem {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  tag: string;
}

export const ROUND_CATEGORIES: CategoryItem[] = [
  { id: '1', name: 'High Protein', icon: 'flame', tag: 'High Protein' },
  { id: '2', name: 'Low Oil', icon: 'water', tag: 'Low Oil' },
  { id: '3', name: 'Diabetic Care', icon: 'heart', tag: 'Diabetic Friendly' },
  { id: '4', name: 'Pure Vegan', icon: 'leaf', tag: 'Vegan' },
  { id: '5', name: 'Millet Magic', icon: 'nutrition', tag: 'Millet' },
  { id: '6', name: 'Home Tiffin', icon: 'restaurant', tag: 'Tiffin' },
];

interface RoundCategoryIconsProps {
  selectedCategory?: string;
  onSelectCategory: (tag: string) => void;
}

export const RoundCategoryIcons: React.FC<RoundCategoryIconsProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {ROUND_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.tag;
          return (
            <TouchableOpacity
              key={cat.id}
              style={styles.categoryItem}
              onPress={() => {
                triggerHaptic();
                onSelectCategory(isSelected ? 'All' : cat.tag);
              }}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.iconCircle,
                  isSelected && styles.iconCircleSelected,
                ]}
              >
                <Ionicons
                  name={cat.icon}
                  size={24}
                  color={isSelected ? '#FFFFFF' : tokens.deepGreen}
                />
              </View>
              <Text
                style={[
                  styles.categoryLabel,
                  isSelected && styles.categoryLabelSelected,
                ]}
                numberOfLines={1}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    gap: 14,
  },
  categoryItem: {
    alignItems: 'center',
    minWidth: 64,
    minHeight: 44, // Accessible tap target
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: tokens.freshMint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#C6F6D5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconCircleSelected: {
    backgroundColor: tokens.leafGreen,
    borderColor: tokens.deepGreen,
  },
  categoryLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.text,
    marginTop: 6,
    textAlign: 'center',
  },
  categoryLabelSelected: {
    fontFamily: fontFamilies.bold,
    color: tokens.deepGreen,
  },
});
