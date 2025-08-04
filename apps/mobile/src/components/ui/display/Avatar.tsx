import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
  ImageStyle,
  ImageSourcePropType,
  ColorValue,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassVariant, GlassDepth } from '../layout/Card';

export type GlassAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type GlassAvatarShape = 'circle' | 'square' | 'rounded';

export interface GlassAvatarProps {
  // Image source
  source?: ImageSourcePropType;
  uri?: string;

  // Fallback content
  name?: string;
  initials?: string;
  fallbackIcon?: React.ComponentType<{ size?: number; color?: string }>;

  // Styling
  variant?: GlassVariant;
  depth?: GlassDepth;
  size?: GlassAvatarSize;
  shape?: GlassAvatarShape;
  style?: ViewStyle;
  imageStyle?: ImageStyle;
  textStyle?: TextStyle;

  // Gradient fallback
  gradientColors?: readonly [ColorValue, ColorValue, ...ColorValue[]];
  useGradientFallback?: boolean;

  // Interaction
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;

  // Status indicator
  showStatus?: boolean;
  status?: 'online' | 'offline' | 'away' | 'busy';
  statusPosition?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

  // Badge
  badge?: string | number;
  badgeColor?: string;
  showBadge?: boolean;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export interface GlassAvatarGroupProps {
  avatars: Omit<GlassAvatarProps, 'size' | 'shape'>[];
  size?: GlassAvatarSize;
  shape?: GlassAvatarShape;
  max?: number;
  spacing?: number;
  direction?: 'row' | 'column';
  style?: ViewStyle;
  onPress?: (index: number) => void;
  renderMore?: (count: number) => React.ReactNode;
}

const SizeConfig = {
  xs: {
    size: 24,
    fontSize: 10,
    borderRadius: 12,
    statusSize: 6,
    badgeSize: 14,
    badgeFontSize: 8,
  },
  sm: {
    size: 32,
    fontSize: 12,
    borderRadius: 16,
    statusSize: 8,
    badgeSize: 16,
    badgeFontSize: 9,
  },
  md: {
    size: 40,
    fontSize: 14,
    borderRadius: 20,
    statusSize: 10,
    badgeSize: 18,
    badgeFontSize: 10,
  },
  lg: {
    size: 48,
    fontSize: 16,
    borderRadius: 24,
    statusSize: 12,
    badgeSize: 20,
    badgeFontSize: 11,
  },
  xl: {
    size: 64,
    fontSize: 20,
    borderRadius: 32,
    statusSize: 14,
    badgeSize: 24,
    badgeFontSize: 12,
  },
  xxl: {
    size: 80,
    fontSize: 24,
    borderRadius: 40,
    statusSize: 16,
    badgeSize: 28,
    badgeFontSize: 14,
  },
};

const StatusColors = {
  online: '#10B981',
  offline: '#6B7280',
  away: '#F59E0B',
  busy: '#EF4444',
};

const DefaultGradients: readonly [ColorValue, ColorValue][] = [
  ['#FF6B6B', '#FF8E53'],
  ['#4ECDC4', '#44A08D'],
  ['#45B7D1', '#96C93D'],
  ['#FFA726', '#FB8C00'],
  ['#AB47BC', '#8E24AA'],
  ['#26A69A', '#00ACC1'],
  ['#FF7043', '#D84315'],
  ['#66BB6A', '#43A047'],
];

// Generate initials from name
const generateInitials = (name: string): string => {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');
};

// Generate consistent gradient colors based on name/initials
const generateGradientFromString = (
  str: string
): readonly [ColorValue, ColorValue] => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  const index = Math.abs(hash) % DefaultGradients.length;
  return DefaultGradients[index]!;
};

const StatusIndicator: React.FC<{
  status: 'online' | 'offline' | 'away' | 'busy';
  size: number;
  position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}> = ({ status, size, position }) => {
  const positionStyle = useMemo(() => {
    const offset = 2;
    switch (position) {
      case 'top-right':
        return [statusStyles.basePosition, { top: offset, right: offset }];
      case 'top-left':
        return [statusStyles.basePosition, { top: offset, left: offset }];
      case 'bottom-right':
        return [statusStyles.basePosition, { bottom: offset, right: offset }];
      case 'bottom-left':
        return [statusStyles.basePosition, { bottom: offset, left: offset }];
      default:
        return [statusStyles.basePosition, { top: offset, right: offset }];
    }
  }, [position]);

  const dynamicStatusStyle = useMemo(
    () => ({
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: StatusColors[status],
    }),
    [size, status]
  );

  return (
    <View style={[styles.statusIndicator, dynamicStatusStyle, positionStyle]} />
  );
};

const BadgeIndicator: React.FC<{
  badge: string | number;
  size: number;
  fontSize: number;
  color?: string;
  containerSize: number;
}> = ({ badge, size, fontSize, color = '#EF4444' }) => {
  const dynamicBadgeStyle = useMemo(
    () => ({
      minWidth: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: color,
    }),
    [size, color]
  );

  const dynamicTextStyle = useMemo(
    () => ({
      fontSize,
      lineHeight: fontSize + 2,
    }),
    [fontSize]
  );

  return (
    <View style={[styles.badge, dynamicBadgeStyle]}>
      <Text style={[styles.badgeText, dynamicTextStyle]} numberOfLines={1}>
        {typeof badge === 'number' && badge > 99 ? '99+' : String(badge)}
      </Text>
    </View>
  );
};

export const GlassAvatar: React.FC<GlassAvatarProps> = ({
  source,
  uri,
  name = '',
  initials,
  fallbackIcon: FallbackIcon,
  variant = 'default',
  depth = 2,
  size = 'md',
  shape = 'circle',
  style,
  imageStyle,
  textStyle,
  gradientColors,
  useGradientFallback = true,
  onPress,
  onLongPress,
  disabled = false,
  showStatus = false,
  status = 'offline',
  statusPosition = 'bottom-right',
  badge,
  badgeColor,
  showBadge = false,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const [imageError, setImageError] = useState(false);
  const sizeConfig = SizeConfig[size];

  const displayInitials = useMemo(() => {
    if (initials) {
      return initials;
    }
    if (name) {
      return generateInitials(name);
    }
    return '';
  }, [initials, name]);

  const finalGradientColors = useMemo((): readonly [
    ColorValue,
    ColorValue,
    ...ColorValue[],
  ] => {
    if (gradientColors && gradientColors.length >= 2) {
      return gradientColors;
    }
    if (name || displayInitials) {
      const generated = generateGradientFromString(name || displayInitials);
      if (generated && generated.length >= 2) {
        return generated as readonly [ColorValue, ColorValue, ...ColorValue[]];
      }
    }
    return DefaultGradients[0] as readonly [
      ColorValue,
      ColorValue,
      ...ColorValue[],
    ];
  }, [gradientColors, name, displayInitials]);

  const borderRadius = useMemo(() => {
    switch (shape) {
      case 'circle':
        return sizeConfig.size / 2;
      case 'square':
        return 0;
      case 'rounded':
        return sizeConfig.borderRadius / 2;
      default:
        return sizeConfig.size / 2;
    }
  }, [shape, sizeConfig]);

  const imageSource = useMemo(() => {
    if (source) {
      return source;
    }
    if (uri) {
      return { uri };
    }
    return null;
  }, [source, uri]);

  const showImage = imageSource && !imageError;

  const renderContent = () => {
    if (showImage) {
      return (
        <Image
          source={imageSource}
          style={[
            styles.image,
            avatarStyles.dynamicSize(sizeConfig.size, borderRadius),
            imageStyle,
          ]}
          onError={() => setImageError(true)}
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel || `Avatar for ${name}`}
        />
      );
    }

    if (displayInitials && useGradientFallback) {
      return (
        <LinearGradient
          colors={finalGradientColors}
          style={[
            styles.gradient,
            {
              width: sizeConfig.size,
              height: sizeConfig.size,
              borderRadius,
            },
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text
            style={[
              styles.initials,
              {
                fontSize: sizeConfig.fontSize,
                lineHeight: sizeConfig.fontSize + 2,
              },
              textStyle,
            ]}
          >
            {displayInitials}
          </Text>
        </LinearGradient>
      );
    }

    if (displayInitials) {
      return (
        <View
          style={[
            styles.fallback,
            {
              width: sizeConfig.size,
              height: sizeConfig.size,
              borderRadius,
            },
          ]}
        >
          <Text
            style={[
              styles.initials,
              {
                fontSize: sizeConfig.fontSize,
                lineHeight: sizeConfig.fontSize + 2,
              },
              styles.fallbackInitials,
              textStyle,
            ]}
          >
            {displayInitials}
          </Text>
        </View>
      );
    }

    if (FallbackIcon) {
      return (
        <View
          style={[
            styles.fallback,
            {
              width: sizeConfig.size,
              height: sizeConfig.size,
              borderRadius,
            },
          ]}
        >
          <FallbackIcon
            size={sizeConfig.fontSize * 1.5}
            color="rgba(255, 255, 255, 0.7)"
          />
        </View>
      );
    }

    return (
      <View
        style={[
          styles.fallback,
          {
            width: sizeConfig.size,
            height: sizeConfig.size,
            borderRadius,
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            {
              fontSize: sizeConfig.fontSize,
              lineHeight: sizeConfig.fontSize + 2,
            },
            styles.placeholderInitials,
            textStyle,
          ]}
        >
          ?
        </Text>
      </View>
    );
  };

  const avatar = (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([
        styles.container,
        {
          width: sizeConfig.size,
          height: sizeConfig.size,
          borderRadius,
        },
        disabled && styles.disabled,
        style,
      ])}
    >
      {renderContent()}

      {showStatus && (
        <StatusIndicator
          status={status}
          size={sizeConfig.statusSize}
          position={statusPosition}
        />
      )}

      {showBadge && badge !== undefined && (
        <BadgeIndicator
          badge={badge}
          size={sizeConfig.badgeSize}
          fontSize={sizeConfig.badgeFontSize}
          {...(badgeColor ? { color: badgeColor } : {})}
          containerSize={sizeConfig.size}
        />
      )}
    </GlassCard>
  );

  if (onPress || onLongPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
      >
        {avatar}
      </TouchableOpacity>
    );
  }

  return avatar;
};

export const GlassAvatarGroup: React.FC<GlassAvatarGroupProps> = ({
  avatars,
  size = 'md',
  shape = 'circle',
  max = 4,
  spacing = -8,
  direction = 'row',
  style,
  onPress,
  renderMore,
}) => {
  const visibleAvatars = avatars.slice(0, max);
  const hiddenCount = Math.max(0, avatars.length - max);

  const DefaultMoreComponent = ({ count }: { count: number }) => (
    <GlassAvatar
      size={size}
      shape={shape}
      initials={`+${count}`}
      useGradientFallback={false}
      variant="lighter"
    />
  );

  return (
    <View
      style={[
        styles.group,
        avatarStyles.groupDirection(direction as 'row' | 'column', spacing),
        style,
      ]}
    >
      {visibleAvatars.map((avatarProps, index) => (
        <View
          key={index}
          style={[
            styles.groupItem,
            avatarStyles.groupItemSpacing(
              direction as 'row' | 'column',
              spacing,
              visibleAvatars.length - index
            ),
          ]}
        >
          <GlassAvatar
            {...avatarProps}
            size={size}
            shape={shape}
            onPress={() => onPress?.(index)}
          />
        </View>
      ))}

      {hiddenCount > 0 && (
        <View
          style={[
            styles.groupItem,
            avatarStyles.groupItemSpacing(
              direction as 'row' | 'column',
              spacing,
              0
            ),
          ]}
        >
          {renderMore ? (
            renderMore(hiddenCount)
          ) : (
            <DefaultMoreComponent count={hiddenCount} />
          )}
        </View>
      )}
    </View>
  );
};

// Status indicator styles
const statusStyles = StyleSheet.create({
  basePosition: {
    position: 'absolute',
  },
});

// Avatar dynamic styles
const avatarStyles = {
  dynamicSize: (size: number, borderRadius: number) => ({
    width: size,
    height: size,
    borderRadius,
  }),
  dynamicText: (fontSize: number) => ({
    fontSize,
    lineHeight: fontSize + 2,
  }),
  fallbackBackground: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  fallbackTextColor: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  placeholderTextColor: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  gradientStart: { x: 0, y: 0 },
  gradientEnd: { x: 1, y: 1 },
  groupDirection: (direction: 'row' | 'column', spacing: number) => ({
    flexDirection: direction as 'row' | 'column',
    marginLeft: direction === 'row' ? -spacing : 0,
    marginTop: direction === 'column' ? -spacing : 0,
  }),
  groupItemSpacing: (
    direction: 'row' | 'column',
    spacing: number,
    zIndex: number
  ) => ({
    marginLeft: direction === 'row' ? spacing : 0,
    marginTop: direction === 'column' ? spacing : 0,
    zIndex,
  }),
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  image: {
    resizeMode: 'cover',
  },
  gradient: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  fallbackInitials: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  placeholderInitials: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  initials: {
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  statusIndicator: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  badgeText: {
    color: 'white',
    fontWeight: '600',
    textAlign: 'center',
  },
  group: {
    alignItems: 'center',
  },
  groupItem: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});

export default GlassAvatar;
