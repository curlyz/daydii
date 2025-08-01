import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { ColorValue } from 'react-native';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';
export type BadgeSize = 'small' | 'medium' | 'large';

export interface GlassBadgeProps {
  count?: number;
  text?: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  showZero?: boolean;
  maxCount?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  position?:
    | 'top-right'
    | 'top-left'
    | 'bottom-right'
    | 'bottom-left'
    | 'center';
  children?: React.ReactNode;
}

const VARIANT_CONFIG: Record<
  BadgeVariant,
  {
    colors: readonly [ColorValue, ColorValue];
    backgroundColor: string;
    borderColor: string;
    textColor: string;
  }
> = {
  default: {
    colors: ['#8E8E93', '#6D6D70'] as const,
    backgroundColor: 'rgba(142, 142, 147, 0.15)',
    borderColor: 'rgba(142, 142, 147, 0.3)',
    textColor: '#FFFFFF',
  },
  success: {
    colors: ['#30D158', '#10B981'] as const,
    backgroundColor: 'rgba(48, 209, 88, 0.15)',
    borderColor: 'rgba(48, 209, 88, 0.4)',
    textColor: '#FFFFFF',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'] as const,
    backgroundColor: 'rgba(255, 159, 10, 0.15)',
    borderColor: 'rgba(255, 159, 10, 0.4)',
    textColor: '#FFFFFF',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'] as const,
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
    borderColor: 'rgba(255, 59, 48, 0.4)',
    textColor: '#FFFFFF',
  },
  info: {
    colors: ['#007AFF', '#34AADC'] as const,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    borderColor: 'rgba(0, 122, 255, 0.4)',
    textColor: '#FFFFFF',
  },
};

const SIZE_CONFIG = {
  small: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    fontSize: 10,
    paddingHorizontal: 4,
  },
  medium: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    fontSize: 12,
    paddingHorizontal: 6,
  },
  large: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    fontSize: 14,
    paddingHorizontal: 8,
  },
};

const formatCount = (count: number, maxCount: number = 99): string => {
  if (count <= maxCount) {
    return count.toString();
  }

  if (count < 1000) {
    return `${maxCount}+`;
  } else if (count < 10000) {
    return `${Math.floor(count / 1000)}K+`;
  } else if (count < 1000000) {
    return `${Math.floor(count / 1000)}K+`;
  } else {
    return `${Math.floor(count / 1000000)}M+`;
  }
};

const GlassBadge: React.FC<GlassBadgeProps> = ({
  count,
  text,
  variant = 'default',
  size = 'medium',
  showZero = false,
  maxCount = 99,
  style,
  textStyle,
  position = 'top-right',
  children,
}) => {
  const variantConfig = VARIANT_CONFIG[variant];
  const sizeConfig = SIZE_CONFIG[size];

  // Determine display text
  const displayText =
    text || (count !== undefined ? formatCount(count, maxCount) : '');

  // Don't render if count is 0 and showZero is false
  if (count !== undefined && count === 0 && !showZero) {
    return children ? <View>{children}</View> : null;
  }

  // Don't render if no content to display
  if (!displayText && !text) {
    return children ? <View>{children}</View> : null;
  }

  const getPositionStyle = (): ViewStyle => {
    const offset = size === 'small' ? -8 : size === 'medium' ? -10 : -12;

    switch (position) {
      case 'top-right':
        return { position: 'absolute', top: offset, right: offset, zIndex: 10 };
      case 'top-left':
        return { position: 'absolute', top: offset, left: offset, zIndex: 10 };
      case 'bottom-right':
        return {
          position: 'absolute',
          bottom: offset,
          right: offset,
          zIndex: 10,
        };
      case 'bottom-left':
        return {
          position: 'absolute',
          bottom: offset,
          left: offset,
          zIndex: 10,
        };
      case 'center':
        return { alignSelf: 'center' };
      default:
        return { position: 'absolute', top: offset, right: offset, zIndex: 10 };
    }
  };

  const badgeElement = (
    <View
      style={[
        styles.badge,
        {
          minWidth: sizeConfig.minWidth,
          height: sizeConfig.height,
          borderRadius: sizeConfig.borderRadius,
          paddingHorizontal: sizeConfig.paddingHorizontal,
          backgroundColor: variantConfig.backgroundColor,
          borderColor: variantConfig.borderColor,
        },
        children ? getPositionStyle() : {},
        style,
      ]}
    >
      {/* Gradient background */}
      <LinearGradient
        colors={variantConfig.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Glass overlay */}
      <View
        style={[
          StyleSheet.absoluteFillObject,
          {
            backgroundColor: variantConfig.backgroundColor,
            borderRadius: sizeConfig.borderRadius,
          },
        ]}
      />

      <Text
        style={[
          styles.text,
          {
            fontSize: sizeConfig.fontSize,
            color: variantConfig.textColor,
          },
          textStyle,
        ]}
        numberOfLines={1}
      >
        {displayText}
      </Text>
    </View>
  );

  if (children) {
    return (
      <View style={styles.container}>
        {children}
        {badgeElement}
      </View>
    );
  }

  return badgeElement;
};

// Specialized badge components
export const GlassNotificationBadge: React.FC<
  Omit<GlassBadgeProps, 'variant'> & { count: number }
> = ({ count, ...props }) => (
  <GlassBadge
    {...props}
    count={count}
    variant="error"
    size="small"
    showZero={false}
  />
);

export const GlassStatusBadge: React.FC<
  Omit<GlassBadgeProps, 'count'> & {
    status: 'online' | 'offline' | 'away' | 'busy';
  }
> = ({ status, ...props }) => {
  const statusConfig = {
    online: { variant: 'success' as const, text: '●' },
    offline: { variant: 'default' as const, text: '●' },
    away: { variant: 'warning' as const, text: '●' },
    busy: { variant: 'error' as const, text: '●' },
  };

  return (
    <GlassBadge
      {...props}
      variant={statusConfig[status].variant}
      text={statusConfig[status].text}
      size="small"
    />
  );
};

export const GlassLabelBadge: React.FC<
  Omit<GlassBadgeProps, 'count'> & { label: string }
> = ({ label, ...props }) => (
  <GlassBadge {...props} text={label} size="medium" position="center" />
);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
    zIndex: 1,
  },
});

export default GlassBadge;
