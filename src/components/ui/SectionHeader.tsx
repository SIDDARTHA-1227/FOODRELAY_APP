import React from 'react';
import {
  Text,
  StyleSheet,
  View,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionText?: string;
  onActionPress?: () => void;
  accent?: 'green' | 'saffron';
  style?: ViewStyle;
  rightComponent?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionText,
  onActionPress,
  accent = 'green',
  style,
  rightComponent,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  accent === 'saffron' ? tokens.saffron : tokens.leafGreen,
              },
            ]}
          />
          <Text style={styles.title}>{title}</Text>
        </View>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {rightComponent ? (
        typeof rightComponent === 'string' || typeof rightComponent === 'number' ? (
          <Text style={styles.actionText}>{rightComponent}</Text>
        ) : (
          rightComponent
        )
      ) : actionText && onActionPress ? (
        <TouchableOpacity
          onPress={onActionPress}
          style={styles.actionBtn}
          activeOpacity={0.7}
        >
          <Text style={styles.actionText}>{actionText}</Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={tokens.leafGreen}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
  },
  left: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: tokens.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: tokens.muted,
    marginTop: 2,
    marginLeft: spacing.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: tokens.leafGreen,
    marginRight: 2,
  },
});
