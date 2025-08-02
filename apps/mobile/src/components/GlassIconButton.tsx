import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  ViewStyle,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { ButtonVariant, ButtonSize } from './GlassCard';
import HapticFeedback from '../utils/hapticUtils';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

export interface GlassIconButtonProps {
  children: React.ReactNode; // Icon component
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  style?: ViewStyle;
  hapticEnabled?: boolean;
  testID?: string;
}

export const GlassIconButton: React.FC<GlassIconButtonProps> = ({
  children,
  onPress,
  disabled = false,
  loading = false,
  variant = 'ghost',
  size = 'medium',
  style,
  hapticEnabled = true,
  testID,
}) => {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(1)).current;

  const getButtonStyles = () => {
    const sizeStyles = {
      small: {
        width: 36,
        height: 36,
        borderRadius: 12,
      },
      medium: {
        width: 50,
        height: 50,
        borderRadius: 16,
      },
      large: {
        width: 56,
        height: 56,
        borderRadius: 20,
      },
    };

    const variantStyles = {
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
    };

    return {
      ...sizeStyles[size],
      ...variantStyles[variant],
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    };
  };

  const handlePressIn = () => {
    if (disabled || loading) return;

    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 0.95,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }),
      Animated.timing(opacityValue, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (hapticEnabled) {
      HapticFeedback.selection();
    }
  };

  const handlePressOut = () => {
    if (disabled || loading) return;

    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePress = () => {
    if (disabled || loading || !onPress) return;
    onPress();
  };

  const isInteractionDisabled = disabled || loading;

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={isInteractionDisabled}
      testID={testID}
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
    >
      <AnimatedView
        style={[
          getButtonStyles(),
          {
            transform: [{ scale: scaleValue }],
            opacity: opacityValue,
          },
          isInteractionDisabled && styles.disabled,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size={size === 'small' ? 'small' : 'large'}
            color="rgba(255, 255, 255, 0.9)"
          />
        ) : (
          children
        )}
      </AnimatedView>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
});

export default GlassIconButton;
