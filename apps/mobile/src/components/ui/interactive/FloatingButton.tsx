import React, { useEffect } from 'react';
import {
  Pressable,
  ViewStyle,
  ActivityIndicator,
  View,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import HapticFeedback from '../../../utils/hapticUtils';

export type FABSize = 'small' | 'medium' | 'large';
export type FABPosition = 'bottom-right' | 'bottom-left' | 'bottom-center';

export interface GlassFloatingButtonProps {
  children: React.ReactNode; // Icon component
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  size?: FABSize;
  position?: FABPosition;
  style?: ViewStyle;
  hapticEnabled?: boolean;
  testID?: string;
  extended?: boolean; // For extended FAB with text
  visible?: boolean; // For show/hide animations
}

export const GlassFloatingButton: React.FC<GlassFloatingButtonProps> = ({
  children,
  onPress,
  disabled = false,
  loading = false,
  size = 'medium',
  position = 'bottom-right',
  style,
  hapticEnabled = true,
  testID,
  extended = false,
  visible = true,
}) => {
  const scaleValue = useSharedValue(1);
  const opacityValue = useSharedValue(visible ? 1 : 0);
  const translateYValue = useSharedValue(visible ? 0 : 100);

  const getButtonStyles = () => {
    const sizeStyles = {
      small: {
        width: 48,
        height: 48,
        borderRadius: 24,
      },
      medium: {
        width: 56,
        height: 56,
        borderRadius: 28,
      },
      large: {
        width: 64,
        height: 64,
        borderRadius: 32,
      },
    };

    const extendedSizeStyles = {
      small: {
        minWidth: 48,
        height: 48,
        borderRadius: 24,
        paddingHorizontal: 16,
      },
      medium: {
        minWidth: 56,
        height: 56,
        borderRadius: 28,
        paddingHorizontal: 20,
      },
      large: {
        minWidth: 64,
        height: 64,
        borderRadius: 32,
        paddingHorizontal: 24,
      },
    };

    return {
      ...(extended ? extendedSizeStyles[size] : sizeStyles[size]),
      backgroundColor: 'rgba(59, 130, 246, 0.4)',
      borderColor: 'rgba(96, 165, 250, 0.6)',
      borderWidth: 1,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 8,
    };
  };

  const getPositionStyles = () => {
    const margin = 20;
    const positions = {
      'bottom-right': {
        position: 'absolute' as const,
        bottom: margin,
        right: margin,
      },
      'bottom-left': {
        position: 'absolute' as const,
        bottom: margin,
        left: margin,
      },
      'bottom-center': {
        position: 'absolute' as const,
        bottom: margin,
        alignSelf: 'center' as const,
      },
    };

    return positions[position];
  };

  // Handle visibility animations
  useEffect(() => {
    opacityValue.value = withTiming(visible ? 1 : 0, {
      duration: 200,
    });
    translateYValue.value = withSpring(visible ? 0 : 100, {
      stiffness: 100,
      damping: 8,
    });
  }, [visible, opacityValue, translateYValue]);

  const handlePressIn = () => {
    if (disabled || loading) {
      return;
    }

    scaleValue.value = withSpring(0.9, {
      stiffness: 300,
      damping: 10,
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
      transform: [
        { scale: scaleValue.value },
        { translateY: translateYValue.value },
      ] as const,
      opacity: opacityValue.value,
    };
  });

  return (
    <Animated.View style={[getPositionStyles(), animatedStyle]}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={isInteractionDisabled}
        testID={testID}
        style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
      >
        <View
          style={[
            getButtonStyles(),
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
            <View style={extended ? styles.extendedContent : styles.content}>
              {children}
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
  extendedContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  content: {},
});

export default GlassFloatingButton;
