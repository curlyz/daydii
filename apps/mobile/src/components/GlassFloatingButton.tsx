import React, { useRef, useEffect } from 'react';
import {
  Animated,
  Pressable,
  ViewStyle,
  ActivityIndicator,
  View,
  StyleSheet,
} from 'react-native';
import HapticFeedback from '../utils/hapticUtils';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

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
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const translateYValue = useRef(new Animated.Value(visible ? 0 : 100)).current;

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
    Animated.parallel([
      Animated.timing(opacityValue, {
        toValue: visible ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(translateYValue, {
        toValue: visible ? 0 : 100,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
    ]).start();
  }, [visible, opacityValue, translateYValue]);

  const handlePressIn = () => {
    if (disabled || loading) return;

    Animated.spring(scaleValue, {
      toValue: 0.9,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();

    if (hapticEnabled) {
      HapticFeedback.selection();
    }
  };

  const handlePressOut = () => {
    if (disabled || loading) return;

    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  };

  const handlePress = () => {
    if (disabled || loading || !onPress) return;
    onPress();
  };

  const isInteractionDisabled = disabled || loading;

  return (
    <AnimatedView
      style={[
        getPositionStyles(),
        {
          transform: [{ scale: scaleValue }, { translateY: translateYValue }],
          opacity: opacityValue,
        },
      ]}
    >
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
    </AnimatedView>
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
