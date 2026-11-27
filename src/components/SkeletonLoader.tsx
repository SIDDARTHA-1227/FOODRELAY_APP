import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton, SkeletonCard } from './ui/Skeleton';
import { spacing } from '../theme/spacing';

export const MealCardSkeleton: React.FC = () => {
  return <SkeletonCard />;
};

export const CooksCarouselSkeleton: React.FC = () => {
  return (
    <View style={styles.carouselRow}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.cookSkeletonCard}>
          <Skeleton width={60} height={60} borderRadius={30} />
          <Skeleton width={70} height={12} style={{ marginTop: 8 }} />
          <Skeleton width={50} height={10} style={{ marginTop: 4 }} />
        </View>
      ))}
    </View>
  );
};

export const OrderCardSkeleton: React.FC = () => {
  return (
    <View style={styles.orderCard}>
      <Skeleton width="50%" height={16} />
      <Skeleton width="30%" height={12} style={{ marginTop: 6 }} />
      <View style={styles.orderFooter}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="20%" height={24} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  carouselRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  cookSkeletonCard: {
    alignItems: 'center',
    width: 90,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
});
