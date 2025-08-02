import React, { useEffect } from 'react';
import {
  Pressable,
  ViewStyle,
  TextStyle,
  View,
  StyleSheet,
  Text,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import { ButtonSize } from './GlassCard';
import HapticFeedback from '../utils/hapticUtils';

export interface GlassToggleButtonProps {
  children?: React.ReactNode;
  title?: string;
  isToggled: boolean;
  onToggle: (toggled: boolean) => void;
  disabled?: boolean;
  size?: ButtonSize;
  style?: ViewStyle;
  textStyle?: TextStyle;
  hapticEnabled?: boolean;
  testID?: string;
  activeColor?: string;
  inactiveColor?: string;
}

export const GlassToggleButton: React.FC<GlassToggleButtonProps> = ({
  children,
  title,
  isToggled,
  onToggle,
  disabled = false,
  size = 'medium',
  style,
  textStyle,
  hapticEnabled = true,
  testID,
  activeColor = 'rgba(59, 130, 246, 0.4)',
  inactiveColor = 'rgba(255, 255, 255, 0.1)',
}) => {
  const scale = useSharedValue(1);
  const toggleProgress = useSharedValue(isToggled ? 1 : 0);

  const getButtonStyles = () => {
    const sizeStyles = {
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
    };

    return {
      ...sizeStyles[size],
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    };
  };

  const getTextStyles = () => {
    const sizeTextStyles = {
      small: { fontSize: 14, fontWeight: '600' as const },
      medium: { fontSize: 16, fontWeight: '600' as const },
      large: { fontSize: 18, fontWeight: '700' as const },
    };

    return {
      ...sizeTextStyles[size],
    };
  };

  // Animate to toggled state
  useEffect(() => {
    toggleProgress.value = withTiming(isToggled ? 1 : 0, { duration: 200 });
  }, [isToggled, toggleProgress]);

  const animatedButtonStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      toggleProgress.value,
      [0, 1],
      [inactiveColor, activeColor]
    );

    const borderColor = interpolateColor(
      toggleProgress.value,
      [0, 1],
      ['rgba(255, 255, 255, 0.3)', 'rgba(96, 165, 250, 0.6)']
    );

    return {
      transform: [{ scale: scale.value }],
      backgroundColor,
      borderColor,
    };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      toggleProgress.value,
      [0, 1],
      ['rgba(255, 255, 255, 0.7)', 'rgba(255, 255, 255, 0.95)']
    );

    return {
      color,
    };
  });

  const handlePressIn = () => {
    if (disabled) return;

    scale.value = withSpring(0.95, {
      mass: 1,
      damping: 15,
      stiffness: 300,
    });

    if (hapticEnabled) {
      HapticFeedback.selection();
    }
  };

  const handlePressOut = () => {
    if (disabled) return;

    scale.value = withSpring(1, {
      mass: 1,
      damping: 15,
      stiffness: 300,
    });
  };

  const handlePress = () => {
    if (disabled) return;
    onToggle(!isToggled);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={disabled}
      testID={testID}
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
    >
      <Animated.View
        style={[
          {
            transform: [{ scale: scaleValue }],
            backgroundColor: animatedBackgroundColor,
            borderColor: animatedBorderColor,
          },
          getButtonStyles(),
          disabled && styles.disabled,
          style,
        ]}
      >
        <View style={styles.contentContainer}>
          {children}
          {title && (
            <Animated.Text
              style={[getTextStyles(), { color: animatedTextColor }, textStyle]}
            >
              {title}
            </Animated.Text>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});

export default GlassToggleButton;
