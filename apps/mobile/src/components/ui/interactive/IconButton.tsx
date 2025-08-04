import React from 'react';
import {
  Pressable,
  ViewStyle,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { ButtonVariant, ButtonSize } from '../layout/Card';
import HapticFeedback from '../../../utils/hapticUtils';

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
  const scaleValue = useSharedValue(1);
  const opacityValue = useSharedValue(1);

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
    if (disabled || loading) {
      return;
    }

    scaleValue.value = withSpring(0.95, {
      stiffness: 300,
      damping: 10,
    });
    opacityValue.value = withTiming(0.8, {
      duration: 100,
    });

    if (hapticEnabled) {
      runOnJS(HapticFeedback.selection)();
    }
  };

  const handlePressOut = () => {
    if (disabled || loading) {
      return;
    }

    scaleValue.value = withSpring(1, {
      stiffness: 300,
      damping: 10,
    });
    opacityValue.value = withTiming(1, {
      duration: 150,
    });
  };

  const handlePress = () => {
    if (disabled || loading || !onPress) {
      return;
    }
    onPress();
  };

  const isInteractionDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleValue.value }],
      opacity: opacityValue.value,
    };
  });

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={isInteractionDisabled}
      testID={testID}
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
    >
      <Animated.View
        style={[
          getButtonStyles(),
          animatedStyle,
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
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
});

export default GlassIconButton;
