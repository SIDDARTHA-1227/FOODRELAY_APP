import React from 'react';
import {
  Text,
  StyleSheet,
  View,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tokens } from '../../theme/colors';
import { borderRadius, spacing } from '../../theme/spacing';

export interface BadgeProps {
  label?: string;
  variant?: 'verified' | 'saffron' | 'mint' | 'veg' | 'nonVeg' | 'non-veg' | 'status' | 'outline';
  icon?: string;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
  statusType?: string;
  status?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'mint',
  icon,
  size = 'md',
  style,
  textStyle,
  statusType,
  status,
}) => {
  if (variant === 'veg') {
    return (
      <View style={[styles.vegOuter, style]}>
        <View style={styles.vegInner} />
      </View>
    );
  }

  if (variant === 'nonVeg' || variant === 'non-veg') {
    return (
      <View style={[styles.nonVegOuter, style]}>
        <View style={styles.nonVegInner} />
      </View>
    );
  }

  const isSmall = size === 'sm';
  const effectiveStatus = (status || statusType || '').toLowerCase();

  const variantStyles = {
    verified: {
      bg: tokens.freshMint,
      text: tokens.deepGreen,
      border: '#BBF7D0',
      defaultIcon: 'shield-checkmark',
    },
    saffron: {
      bg: tokens.saffronLight,
      text: tokens.saffronDark,
      border: '#FED7AA',
      defaultIcon: 'star',
    },
    mint: {
      bg: tokens.freshMint,
      text: tokens.leafGreen,
      border: 'transparent',
      defaultIcon: undefined,
    },
    outline: {
      bg: 'transparent',
      text: tokens.text,
      border: tokens.border,
      defaultIcon: undefined,
    },
    status: {
      bg:
        effectiveStatus === 'ready' || effectiveStatus === 'delivered'
          ? tokens.freshMint
          : effectiveStatus === 'preparing'
          ? '#FEF3C7'
          : effectiveStatus === 'accepted' || effectiveStatus === 'picked_up'
          ? '#E0F2FE'
          : tokens.saffronLight,
      text:
        effectiveStatus === 'ready' || effectiveStatus === 'delivered'
          ? tokens.leafGreen
          : effectiveStatus === 'preparing'
          ? '#D97706'
          : effectiveStatus === 'accepted' || effectiveStatus === 'picked_up'
          ? '#0284C7'
          : tokens.saffronDark,
      border: 'transparent',
      defaultIcon: undefined,
    },
  }[variant] || {
    bg: tokens.freshMint,
    text: tokens.leafGreen,
    border: 'transparent',
    defaultIcon: undefined,
  };

  const resolvedIcon = icon || (variantStyles as any).defaultIcon;
  const resolvedLabel = label || (variant === 'status' && effectiveStatus ? effectiveStatus.toUpperCase() : undefined);

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: variantStyles.bg,
          borderColor: variantStyles.border,
          paddingVertical: isSmall ? 3 : 5,
          paddingHorizontal: isSmall ? 8 : 10,
        },
        style,
      ]}
    >
      {resolvedIcon && (
        <Ionicons
          name={resolvedIcon as any}
          size={isSmall ? 11 : 13}
          color={variantStyles.text}
          style={styles.icon}
        />
      )}
      {resolvedLabel && (
        <Text
          style={[
            styles.text,
            {
              color: variantStyles.text,
              fontSize: isSmall ? 10 : 12,
            },
            textStyle,
          ]}
        >
          {resolvedLabel}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: 4,
  },
  icon: {
    marginRight: 2,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  vegOuter: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#16A34A',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  vegInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  nonVegOuter: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  nonVegInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
});
