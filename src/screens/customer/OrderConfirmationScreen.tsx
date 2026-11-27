import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  FadeIn,
  FadeInUp,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { tokens } from '../../theme/colors';
import { borderRadius, shadows, spacing } from '../../theme/spacing';
import { fontFamilies } from '../../theme/typography';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { triggerHaptic, useReduceMotion } from '../../utils/animation';

const CONFETTI_COLORS = ['#16A34A', '#FF8A00', '#0F5132', '#DCFCE7', '#EA580C', '#38BDF8'];

const CONFETTI_PIECES = [
  { id: 1, angle: 30, distance: 75, size: 8, color: CONFETTI_COLORS[0] },
  { id: 2, angle: 75, distance: 85, size: 10, color: CONFETTI_COLORS[1] },
  { id: 3, angle: 120, distance: 80, size: 7, color: CONFETTI_COLORS[2] },
  { id: 4, angle: 165, distance: 90, size: 9, color: CONFETTI_COLORS[3] },
  { id: 5, angle: 210, distance: 70, size: 8, color: CONFETTI_COLORS[4] },
  { id: 6, angle: 255, distance: 85, size: 10, color: CONFETTI_COLORS[5] },
  { id: 7, angle: 300, distance: 75, size: 7, color: CONFETTI_COLORS[0] },
  { id: 8, angle: 345, distance: 88, size: 9, color: CONFETTI_COLORS[1] },
];

export const OrderConfirmationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { orderId, cookName, total, address } = route.params || {};

  const reduceMotion = useReduceMotion();
  const checkScale = useSharedValue(reduceMotion ? 1 : 0);
  const confettiProgress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    triggerHaptic();
    if (!reduceMotion) {
      checkScale.value = withSpring(1, { damping: 12, stiffness: 180 });
      confettiProgress.value = withDelay(
        100,
        withTiming(1, { duration: 380 })
      );
    }
  }, [reduceMotion]);

  const emblemAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Confetti + Success Emblem Area */}
        <View style={styles.emblemWrapper}>
          {CONFETTI_PIECES.map((piece) => {
            const rad = (piece.angle * Math.PI) / 180;
            const targetX = Math.cos(rad) * piece.distance;
            const targetY = Math.sin(rad) * piece.distance;

            const style = useAnimatedStyle(() => {
              const x = targetX * confettiProgress.value;
              const y = targetY * confettiProgress.value;
              const opacity = 1 - confettiProgress.value * 0.4;
              const scale = confettiProgress.value;
              return {
                transform: [{ translateX: x }, { translateY: y }, { scale }],
                opacity,
              };
            });

            return (
              <Animated.View
                key={piece.id}
                style={[
                  styles.confettiDot,
                  {
                    width: piece.size,
                    height: piece.size,
                    borderRadius: piece.size / 2,
                    backgroundColor: piece.color,
                  },
                  style,
                ]}
              />
            );
          })}

          <Animated.View style={[styles.emblemCircle, emblemAnimatedStyle]}>
            <Ionicons name="checkmark-sharp" size={48} color="#FFFFFF" />
          </Animated.View>
        </View>

        <Animated.Text entering={FadeInUp.delay(180).duration(240)} style={styles.title}>
          Order Placed!
        </Animated.Text>
        <Animated.Text entering={FadeInUp.delay(240).duration(240)} style={styles.subtitle}>
          Your order has been sent to <Text style={styles.boldText}>{cookName || 'the home chef'}</Text> who will cook it fresh.
        </Animated.Text>

        {/* Order Details Card */}
        <Card style={styles.detailsCard} padding="md">
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order ID</Text>
            <Badge label={orderId || 'ORD-982134'} variant="mint" size="sm" />
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Estimated Delivery</Text>
            <View style={styles.etaRow}>
              <Ionicons name="time" size={14} color={tokens.leafGreen} />
              <Text style={styles.etaText}>35 - 45 mins</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Amount</Text>
            <Text style={styles.totalText}>₹{total || 185}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.addressSection}>
            <Text style={styles.addressLabel}>Delivering To:</Text>
            <Text style={styles.addressText} numberOfLines={2}>
              {address || '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru'}
            </Text>
          </View>
        </Card>

        {/* Assurance Pill */}
        <View style={styles.assurancePill}>
          <Ionicons name="leaf" size={16} color={tokens.deepGreen} />
          <Text style={styles.assuranceText}>
            Zero palm oil • Cooked fresh to order in a clean home kitchen
          </Text>
        </View>

        {/* Actions */}
        <Button
          title="Track Live in Orders Tab"
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => {
            triggerHaptic();
            navigation.navigate('CustomerTabs', { screen: 'Orders' });
          }}
          icon="receipt-outline"
          style={{ marginBottom: spacing.sm, minHeight: 48 }}
        />

        <Button
          title="Explore More Meals"
          variant="ghost"
          size="md"
          fullWidth
          onPress={() => {
            triggerHaptic();
            navigation.navigate('CustomerTabs', { screen: 'Home' });
          }}
          style={{ minHeight: 44 }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.warmCream,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  content: {
    width: '100%',
    alignItems: 'center',
  },
  emblemWrapper: {
    position: 'relative',
    width: 90,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  confettiDot: {
    position: 'absolute',
  },
  emblemCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: tokens.leafGreen,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.greenGlow,
  },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 24,
    color: tokens.text,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: tokens.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  boldText: {
    fontFamily: fontFamilies.bold,
    color: tokens.deepGreen,
  },
  detailsCard: {
    width: '100%',
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabel: {
    fontFamily: fontFamilies.medium,
    fontSize: 13,
    color: tokens.muted,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  etaText: {
    fontFamily: fontFamilies.bold,
    fontSize: 13,
    color: tokens.leafGreen,
  },
  totalText: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: tokens.deepGreen,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1E9D6',
    marginVertical: 8,
  },
  addressSection: {
    paddingTop: 4,
  },
  addressLabel: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    color: tokens.muted,
    marginBottom: 2,
  },
  addressText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: tokens.text,
    lineHeight: 17,
  },
  assurancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: tokens.freshMint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    marginBottom: spacing.lg,
  },
  assuranceText: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    color: tokens.deepGreen,
    flexShrink: 1,
  },
});
