import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  ActivityIndicator,
  Text,
  TextStyle,
  Pressable,
  ColorValue,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassVariant, GlassDepth } from '../forms/FormTypes';
import HapticFeedback from '../../../utils/hapticUtils';

// Use Animated components from react-native-reanimated

export type { GlassVariant, GlassDepth };
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'ghost'
  | 'prominent';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  className?: string;
}

// Helper functions for GlassCard styles
const getGlassCardBaseStyles = () => ({
  borderRadius: 16,
  borderWidth: 1,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowRadius: 8,
  elevation: 4,
  // CRITICAL: Always enable hardware acceleration for smooth scrolling
  shouldRasterizeIOS: true,
  renderToHardwareTextureAndroid: true,
});

const getGlassCardDepthStyles = () =>
  ({
    1: {
      backgroundColor: 'rgba(255, 255, 255, 0.05)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      shadowOpacity: 0.08,
    },
    2: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderColor: 'rgba(255, 255, 255, 0.2)',
      shadowOpacity: 0.1,
    },
    3: {
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
      borderColor: 'rgba(255, 255, 255, 0.25)',
      shadowOpacity: 0.12,
    },
    4: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderColor: 'rgba(255, 255, 255, 0.3)',
      shadowOpacity: 0.15,
    },
    5: {
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      borderColor: 'rgba(255, 255, 255, 0.35)',
      shadowOpacity: 0.18,
    },
    shallow: {
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
      borderColor: 'rgba(255, 255, 255, 0.08)',
      shadowOpacity: 0.06,
    },
    medium: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderColor: 'rgba(255, 255, 255, 0.2)',
      shadowOpacity: 0.1,
    },
    deep: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderColor: 'rgba(255, 255, 255, 0.3)',
      shadowOpacity: 0.15,
    },
    deeper: {
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      borderColor: 'rgba(255, 255, 255, 0.35)',
      shadowOpacity: 0.18,
    },
  }) as const;

const getGlassCardVariantStyles = (depth: GlassDepth) => {
  const depthStyles = getGlassCardDepthStyles();

  return {
    default: depthStyles[depth],
    darker: {
      backgroundColor: 'rgba(0, 0, 0, 0.2)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      shadowOpacity: 0.2,
    },
    lighter: {
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
      borderColor: 'rgba(255, 255, 255, 0.4)',
      shadowOpacity: 0.08,
    },
    subtle: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderColor: 'rgba(255, 255, 255, 0.15)',
      shadowOpacity: 0.05,
    },
    primary: {
      backgroundColor: 'rgba(59, 130, 246, 0.3)',
      borderColor: 'rgba(96, 165, 250, 0.5)',
      shadowOpacity: 0.15,
    },
    prominent: {
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
      borderColor: 'rgba(255, 255, 255, 0.3)',
      shadowOpacity: 0.2,
    },
  };
};

const GlassCard: React.FC<GlassCardProps> = ({
  children,
  variant = 'default',
  depth = 2,
  style,
}) => {
  const glassStyles = {
    ...getGlassCardBaseStyles(),
    ...getGlassCardVariantStyles(depth)[variant],
  };

  return <View style={[glassStyles, style]}>{children}</View>;
};

// Specialized glass components for common use cases

export interface GlassButtonProps {
  children?: React.ReactNode;
  title?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  style?: ViewStyle;
  textStyle?: TextStyle;
  hapticEnabled?: boolean;
  testID?: string;
  iconLeft?: string;
  iconRight?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  animateOnPress?: boolean;
  backgroundColor?: string;
  textColor?: string;
}

// Helper functions for GlassButton styles
const getButtonSizeStyles = () => ({
  small: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 12,
  },
  medium: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    minHeight: 50,
    borderRadius: 16,
  },
  large: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    minHeight: 56,
    borderRadius: 20,
  },
});

const getButtonVariantStyles = () => ({
  primary: {
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    borderColor: 'rgba(96, 165, 250, 0.5)',
    borderWidth: 1,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderWidth: 1.5,
  },
  danger: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    borderColor: 'rgba(248, 113, 113, 0.5)',
    borderWidth: 1,
  },
  ghost: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'transparent',
    borderWidth: 0,
  },
  prominent: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderWidth: 1,
  },
});

const getButtonTextSizeStyles = () => ({
  small: { fontSize: 14, fontWeight: '600' as const },
  medium: { fontSize: 16, fontWeight: '600' as const },
  large: { fontSize: 18, fontWeight: '700' as const },
});

const getButtonTextVariantStyles = () => ({
  primary: { color: 'rgba(255, 255, 255, 0.95)' },
  secondary: { color: 'rgba(255, 255, 255, 0.9)' },
  danger: { color: 'rgba(255, 255, 255, 0.95)' },
  ghost: { color: 'rgba(255, 255, 255, 0.8)' },
  prominent: { color: 'rgba(255, 255, 255, 0.95)' },
});

// Hook for button animation logic
const useButtonAnimation = (
  disabled: boolean,
  loading: boolean,
  hapticEnabled: boolean,
  animateOnPress: boolean
) => {
  const scaleValue = useSharedValue(1);
  const opacityValue = useSharedValue(1);

  const handlePressIn = () => {
    if (disabled || loading) {
      return;
    }

    if (animateOnPress) {
      scaleValue.value = withSpring(0.95, {
        damping: 10,
        stiffness: 300,
      });
      opacityValue.value = withTiming(0.8, { duration: 100 });
    }

    if (hapticEnabled) {
      HapticFeedback.selection();
    }
  };

  const handlePressOut = () => {
    if (disabled || loading) {
      return;
    }

    if (animateOnPress) {
      scaleValue.value = withSpring(1, {
        damping: 10,
        stiffness: 300,
      });
      opacityValue.value = withTiming(1, { duration: 150 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleValue.value }],
      opacity: opacityValue.value,
    };
  });

  return { handlePressIn, handlePressOut, animatedStyle };
};

// Helper to create combined button styles
const createGlassButtonStyles = (
  size: ButtonSize,
  variant: ButtonVariant,
  backgroundColor?: string,
  textColor?: string
) => {
  const buttonStyles = {
    ...getButtonSizeStyles()[size],
    ...getButtonVariantStyles()[variant],
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
    ...(backgroundColor && { backgroundColor }),
  };

  const textStyles = {
    ...getButtonTextSizeStyles()[size],
    ...getButtonTextVariantStyles()[variant],
    ...(textColor && { color: textColor }),
  };

  return { buttonStyles, textStyles };
};

export const GlassButton: React.FC<GlassButtonProps> = ({
  children,
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  size = 'medium',
  style,
  textStyle,
  hapticEnabled = true,
  testID,
  iconLeft,
  iconRight,
  accessibilityLabel,
  accessibilityHint,
  animateOnPress = true,
  backgroundColor,
  textColor,
}) => {
  const { handlePressIn, handlePressOut, animatedStyle } = useButtonAnimation(
    disabled,
    loading,
    hapticEnabled,
    animateOnPress
  );

  const { buttonStyles, textStyles } = createGlassButtonStyles(
    size,
    variant,
    backgroundColor,
    textColor
  );

  const handlePress = () => {
    if (disabled || loading || !onPress) {
      return;
    }
    onPress();
  };

  const isInteractionDisabled = disabled || loading;

  return (
    <GlassButtonRender
      handlePressIn={handlePressIn}
      handlePressOut={handlePressOut}
      handlePress={handlePress}
      isInteractionDisabled={isInteractionDisabled}
      testID={testID}
      buttonStyles={buttonStyles}
      animatedStyle={animatedStyle}
      style={style}
      loading={loading}
      size={size}
      title={title}
      textStyles={textStyles}
      textStyle={textStyle}
      children={children}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      iconLeft={iconLeft}
      iconRight={iconRight}
    />
  );
};

// Extracted render component
interface GlassButtonRenderProps {
  handlePressIn: () => void;
  handlePressOut: () => void;
  handlePress: () => void;
  isInteractionDisabled: boolean;
  testID?: string;
  buttonStyles: ViewStyle;
  animatedStyle: ViewStyle;
  style?: ViewStyle;
  loading: boolean;
  size: ButtonSize;
  title?: string;
  textStyles: TextStyle;
  textStyle?: TextStyle;
  children?: React.ReactNode;
  disabled: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  iconLeft?: string;
  iconRight?: string;
}

const GlassButtonRender: React.FC<GlassButtonRenderProps> = ({
  handlePressIn,
  handlePressOut,
  handlePress,
  isInteractionDisabled,
  testID,
  buttonStyles,
  animatedStyle,
  style,
  loading,
  size,
  title,
  textStyles,
  textStyle,
  children,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  iconLeft,
  iconRight,
}) => (
  <Pressable
    onPressIn={handlePressIn}
    onPressOut={handlePressOut}
    onPress={handlePress}
    disabled={isInteractionDisabled}
    testID={testID}
    style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityHint={accessibilityHint}
    accessibilityState={{ disabled }}
  >
    <Animated.View
      style={[
        buttonStyles,
        animatedStyle,
        isInteractionDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      <GlassButtonContent
        loading={loading}
        size={size}
        title={title}
        textStyles={textStyles}
        textStyle={textStyle}
        children={children}
        iconLeft={iconLeft}
        iconRight={iconRight}
      />
    </Animated.View>
  </Pressable>
);

// Extracted button content component
interface GlassButtonContentProps {
  loading: boolean;
  size: ButtonSize;
  title?: string;
  textStyles: TextStyle;
  textStyle?: TextStyle;
  children?: React.ReactNode;
  iconLeft?: string;
  iconRight?: string;
}

const GlassButtonContent: React.FC<GlassButtonContentProps> = ({
  loading,
  size,
  title,
  textStyles,
  textStyle,
  children,
  iconLeft,
  iconRight,
}) => {
  if (loading) {
    return (
      <ActivityIndicator
        size={size === 'small' ? 'small' : 'large'}
        color="rgba(255, 255, 255, 0.9)"
      />
    );
  }

  return (
    <View style={styles.buttonContentContainer}>
      {iconLeft && (
        <Text
          style={[
            textStyles,
            textStyle,
            title
              ? styles.iconWithTitleMarginRight
              : styles.iconWithoutTitleMargin,
          ]}
        >
          {iconLeft}
        </Text>
      )}
      {title && <Text style={[textStyles, textStyle]}>{title}</Text>}
      {iconRight && (
        <Text
          style={[
            textStyles,
            textStyle,
            title
              ? styles.iconWithTitleMarginLeft
              : styles.iconWithoutTitleMargin,
          ]}
        >
          {iconRight}
        </Text>
      )}
      {children}
    </View>
  );
};

export const GlassProgressBar: React.FC<{
  progress: number; // 0-1
  height?: number;
  style?: ViewStyle;
}> = ({ progress, height = 8, style }) => {
  return (
    <GlassCard
      variant="lighter"
      depth={1}
      style={StyleSheet.flatten([{ height }, style])}
    >
      <LinearGradient
        colors={['#30D158', '#10B981']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.progressFill,
          {
            width: `${Math.max(0, Math.min(100, progress * 100))}%`,
          },
        ]}
      />
    </GlassCard>
  );
};

export const GlassStatusIndicator: React.FC<{
  status: 'active' | 'inactive' | 'warning' | 'error';
  size?: number;
}> = ({ status, size = 12 }) => {
  const statusColors = {
    active: '#30D158',
    inactive: '#8E8E93',
    warning: '#FF9F0A',
    error: '#FF3B30',
  };

  return (
    <View
      style={[
        styles.statusIndicator,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: statusColors[status],
        },
      ]}
    />
  );
};

// Higher-order component for glass background
export const withGlassBackground = <P extends object>(
  Component: React.ComponentType<P>
): React.FC<
  P & {
    backgroundGradient?: readonly [ColorValue, ColorValue, ...ColorValue[]];
  }
> => {
  const WithGlassBackground = ({
    backgroundGradient,
    ...props
  }: P & {
    backgroundGradient?: readonly [ColorValue, ColorValue, ...ColorValue[]];
  }) => (
    <View style={styles.container}>
      <LinearGradient
        colors={
          backgroundGradient || (['#87CEEB', '#98D8E8', '#FFE4B5'] as const)
        }
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <Component {...(props as P)} />
    </View>
  );

  WithGlassBackground.displayName = `withGlassBackground(${Component.displayName || Component.name || 'Component'})`;

  return WithGlassBackground as React.FC<
    P & {
      backgroundGradient?: readonly [ColorValue, ColorValue, ...ColorValue[]];
    }
  >;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  progressFill: {
    borderRadius: 6,
    height: '100%',
  },
  statusIndicator: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonContentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWithTitleMarginRight: {
    marginRight: 8,
  },
  iconWithTitleMarginLeft: {
    marginLeft: 8,
  },
  iconWithoutTitleMargin: {
    marginRight: 0,
    marginLeft: 0,
  },
});

GlassCard.displayName = 'GlassCard';

export default GlassCard;
