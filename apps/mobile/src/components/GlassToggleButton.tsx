import React, { useRef, useEffect } from 'react';
import {
  Animated,
  Pressable,
  ViewStyle,
  TextStyle,
  Platform,
  View,
  StyleSheet,
} from 'react-native';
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
  const scaleValue = useRef(new Animated.Value(1)).current;
  const backgroundColorValue = useRef(
    new Animated.Value(isToggled ? 1 : 0)
  ).current;
  const borderColorValue = useRef(
    new Animated.Value(isToggled ? 1 : 0)
  ).current;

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
    Animated.parallel([
      Animated.timing(backgroundColorValue, {
        toValue: isToggled ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.timing(borderColorValue, {
        toValue: isToggled ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [isToggled, backgroundColorValue, borderColorValue]);

  const animatedBackgroundColor = backgroundColorValue.interpolate({
    inputRange: [0, 1],
    outputRange: [inactiveColor, activeColor],
  });

  const animatedBorderColor = borderColorValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255, 255, 255, 0.3)', 'rgba(96, 165, 250, 0.6)'],
  });

  const animatedTextColor = borderColorValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255, 255, 255, 0.7)', 'rgba(255, 255, 255, 0.95)'],
  });

  const handlePressIn = () => {
    if (disabled) return;

    Animated.spring(scaleValue, {
      toValue: 0.95,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();

    if (hapticEnabled) {
      HapticFeedback.selection();
    }
  };

  const handlePressOut = () => {
    if (disabled) return;

    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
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
