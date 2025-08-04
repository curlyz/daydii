import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';
import {
  GlassCheckboxProps,
  getGlassFormStyles,
  GlassVariant,
} from './FormTypes';

// Checkmark Icon Component
const CheckmarkIcon: React.FC<{
  color: string;
  size: number;
  opacity: Animated.SharedValue<number>;
  scale: Animated.SharedValue<number>;
}> = ({ color, size, opacity, scale }) => {
  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  return (
    <Animated.View style={[styles.checkmarkContainer, animatedStyle]}>
      <Text style={[styles.checkmark, { color, fontSize: size * 0.7 }]}>✓</Text>
    </Animated.View>
  );
};

const GlassCheckbox: React.FC<GlassCheckboxProps> = ({
  checked,
  onValueChange,
  size = 'medium',
  variant = 'default',
  disabled = false,
  error = false,
  errorMessage,
  title,
  label,
  checkColor = '#30D158',
  uncheckedColor = 'rgba(255, 255, 255, 0.3)',
  titleStyle,
  containerStyle,
  style,
  testID,
}) => {
  const checkOpacity = useSharedValue(checked ? 1 : 0);
  const checkScale = useSharedValue(checked ? 1 : 0);
  const boxScale = useSharedValue(1);
  const boxAnimation = useSharedValue(checked ? 1 : 0);

  // Size configurations
  const sizeConfig = {
    small: {
      boxSize: 20,
      checkSize: 14,
      borderRadius: 4,
      titleSize: 14,
    },
    medium: {
      boxSize: 24,
      checkSize: 18,
      borderRadius: 6,
      titleSize: 16,
    },
    large: {
      boxSize: 28,
      checkSize: 22,
      borderRadius: 8,
      titleSize: 18,
    },
  };

  const config = sizeConfig[size];
  const currentStyles = getGlassFormStyles(
    false,
    error,
    disabled,
    variant as GlassVariant
  );

  // Animate checkbox state changes
  useEffect(() => {
    checkOpacity.value = withSpring(checked ? 1 : 0, {
      damping: 8,
      stiffness: 150,
    });
    checkScale.value = withSpring(checked ? 1 : 0, {
      damping: 12,
      stiffness: 200,
    });
    boxAnimation.value = withTiming(checked ? 1 : 0, {
      duration: 200,
    });
  }, [checked, checkOpacity, checkScale, boxAnimation]);

  const handlePress = () => {
    if (disabled) {
      return;
    }

    // Bounce animation for press feedback
    boxScale.value = withSequence(
      withTiming(0.9, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );

    onValueChange?.(!checked);
  };

  // Animated styles
  const animatedBoxStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      boxAnimation.value,
      [0, 1],
      [currentStyles.baseBackground!, checkColor]
    );
    const borderColor = interpolateColor(
      boxAnimation.value,
      [0, 1],
      [uncheckedColor, checkColor]
    );

    return {
      backgroundColor,
      borderColor,
      transform: [{ scale: boxScale.value }],
    };
  });

  const displayTitle = title || label;

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handlePress}
        disabled={disabled}
        style={[styles.touchContainer, style]}
        testID={`${testID}-touch`}
      >
        {/* Checkbox */}
        <Animated.View
          style={[
            styles.checkbox,
            {
              width: config.boxSize,
              height: config.boxSize,
              borderRadius: config.borderRadius,
              borderWidth: currentStyles.borderWidth,
            },
            animatedBoxStyle,
            disabled && styles.checkboxDisabled,
            error && styles.checkboxError,
          ]}
        >
          {/* Checkmark */}
          <CheckmarkIcon
            color="#FFFFFF"
            size={config.checkSize}
            opacity={checkOpacity}
            scale={checkScale}
          />
        </Animated.View>

        {/* Title/Label */}
        {displayTitle && (
          <View style={styles.titleContainer}>
            <Text
              style={[
                styles.title,
                {
                  fontSize: config.titleSize,
                  color: currentStyles.textColor,
                },
                disabled && styles.titleDisabled,
                error && styles.titleError,
                titleStyle,
              ]}
            >
              {displayTitle}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Error Message */}
      {error && errorMessage && (
        <Text style={styles.errorText} testID={`${testID}-error`}>
          {errorMessage}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  touchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  checkbox: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  checkboxDisabled: {
    opacity: 0.5,
    shadowOpacity: 0.1,
  },
  checkboxError: {
    borderColor: '#FF3B30',
    borderWidth: 2,
  },
  checkmarkContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  checkmark: {
    fontWeight: 'bold',
    textAlign: 'center',
    ...Platform.select({
      ios: {
        fontFamily: 'Helvetica Neue',
      },
      android: {
        fontFamily: 'Roboto',
      },
    }),
  },
  titleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontWeight: '500',
    lineHeight: 22,
  },
  titleDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  titleError: {
    color: '#FF3B30',
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
    marginTop: 4,
    marginLeft: 36, // Align with title text
  },
});

export default GlassCheckbox;
