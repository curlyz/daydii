import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';

export interface BadgeProps {
  count?: number;
  maxCount?: number;
  showDot?: boolean;
  color?: string;
}

export interface GlassTabButtonProps {
  title: string;
  icon?: React.ReactNode;
  isActive?: boolean;
  badge?: BadgeProps;
  onPress?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'prominent' | 'subtle';
}

const GlassTabButton: React.FC<GlassTabButtonProps> = ({
  title,
  icon,
  isActive = false,
  badge,
  onPress,
  style,
  textStyle,
  disabled = false,
  size = 'medium',
  variant = 'default',
}) => {
  const animatedValue = React.useRef(
    new Animated.Value(isActive ? 1 : 0)
  ).current;
  const scaleValue = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: isActive ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isActive, animatedValue]);

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const getContainerStyle = (): ViewStyle => {
    const baseStyle = styles.container;
    const sizeStyle =
      styles[
        `container${size.charAt(0).toUpperCase() + size.slice(1)}` as keyof typeof styles
      ];
    const variantStyle =
      styles[
        `variant${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof styles
      ];

    return [baseStyle, sizeStyle, variantStyle, style].reduce(
      (acc, curr) => ({ ...acc, ...curr }),
      {}
    );
  };

  const getGlassStyle = (): ViewStyle => {
    if (disabled) return styles.glassDisabled;
    if (isActive) return styles.glassActive;
    return styles.glassInactive;
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle = styles.text;
    const sizeStyle =
      styles[
        `text${size.charAt(0).toUpperCase() + size.slice(1)}` as keyof typeof styles
      ];
    const activeStyle = isActive ? styles.textActive : styles.textInactive;
    const disabledStyle = disabled ? styles.textDisabled : {};

    return [baseStyle, sizeStyle, activeStyle, disabledStyle, textStyle].reduce(
      (acc, curr) => ({ ...acc, ...curr }),
      {}
    );
  };

  const renderBadge = () => {
    if (!badge) return null;

    if (badge.showDot) {
      return (
        <View
          style={[
            styles.badgeDot,
            { backgroundColor: badge.color || '#FF6B35' },
          ]}
        />
      );
    }

    if (badge.count && badge.count > 0) {
      const displayCount =
        badge.maxCount && badge.count > badge.maxCount
          ? `${badge.maxCount}+`
          : badge.count.toString();

      return (
        <View
          style={[
            styles.badgeContainer,
            { backgroundColor: badge.color || '#FF6B35' },
          ]}
        >
          <Text style={styles.badgeText}>{displayCount}</Text>
        </View>
      );
    }

    return null;
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleValue }] }]}>
      <TouchableOpacity
        style={getContainerStyle()}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <View style={styles.backgroundContainer}>
          <BlurView
            intensity={isActive ? 35 : 25}
            tint="dark"
            style={styles.blurView}
          />
          <Animated.View
            style={[
              styles.glassOverlay,
              getGlassStyle(),
              {
                opacity: animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.1, 0.25],
                }),
              },
            ]}
          />
          <Animated.View
            style={[
              styles.glowEffect,
              {
                opacity: animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.4],
                }),
              },
            ]}
          />
        </View>

        <View style={styles.content}>
          {icon && (
            <View
              style={[
                styles.iconContainer,
                isActive && styles.iconContainerActive,
              ]}
            >
              {icon}
            </View>
          )}
          <Text style={getTextStyle()}>{title}</Text>
        </View>

        {renderBadge()}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  containerSmall: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
  containerMedium: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  containerLarge: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    minHeight: 52,
  },
  variantDefault: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
  },
  variantProminent: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  variantSubtle: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  backgroundContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  blurView: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  glassOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  glassActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  glassInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  glassDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  glowEffect: {
    position: 'absolute',
    left: -2,
    right: -2,
    top: -2,
    bottom: -2,
    backgroundColor: '#FF6B35',
    borderRadius: 18,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 12,
    zIndex: -1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    gap: 8,
  },
  iconContainer: {
    padding: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  iconContainerActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  textSmall: {
    fontSize: 14,
    lineHeight: 20,
  },
  textMedium: {
    fontSize: 16,
    lineHeight: 24,
  },
  textLarge: {
    fontSize: 18,
    lineHeight: 28,
  },
  textActive: {
    color: '#FFFFFF',
  },
  textInactive: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  textDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  badgeContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 2,
  },
});

export default GlassTabButton;
