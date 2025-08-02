import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Platform,
} from 'react-native';
import { GlassCheckboxProps, getGlassFormStyles } from './GlassFormTypes';
import { useUIColors } from '../hooks/useUIColors';

// Checkmark Icon Component
const CheckmarkIcon: React.FC<{
  color: string;
  size: number;
  opacity: Animated.AnimatedValue;
  scale: Animated.AnimatedValue;
}> = ({ color, size, opacity, scale }) => (
  <Animated.View
    style={[
      styles.checkmarkContainer,
      {
        opacity,
        transform: [{ scale }],
      },
    ]}
  >
    <Text style={[styles.checkmark, { color, fontSize: size * 0.7 }]}>✓</Text>
  </Animated.View>
);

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
  checkColor,
  uncheckedColor = 'rgba(255, 255, 255, 0.3)',
  titleStyle,
  containerStyle,
  style,
  testID,
}) => {
  // Use dynamic colors based on background
  const uiColors = useUIColors();
  const dynamicCheckColor = checkColor || uiColors.primary;
  const dynamicErrorColor = uiColors.error;
  
  const checkOpacity = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const checkScale = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const boxScale = useRef(new Animated.Value(1)).current;
  const boxAnimation = useRef(new Animated.Value(checked ? 1 : 0)).current;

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
  const currentStyles = getGlassFormStyles(variant);

  // Animate checkbox state changes
  useEffect(() => {
    Animated.parallel([
      Animated.spring(checkOpacity, {
        toValue: checked ? 1 : 0,
        useNativeDriver: true,
        bounciness: 8,
        speed: 12,
      }),
      Animated.spring(checkScale, {
        toValue: checked ? 1 : 0,
        useNativeDriver: true,
        bounciness: 12,
        speed: 14,
      }),
      Animated.timing(boxAnimation, {
        toValue: checked ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [checked, checkOpacity, checkScale, boxAnimation]);

  const handlePress = () => {
    if (disabled) return;

    // Bounce animation for press feedback
    Animated.sequence([
      Animated.timing(boxScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(boxScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onValueChange?.(!checked);
  };

  // Animated styles
  const boxBackgroundColor = boxAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [currentStyles.baseBackground!, dynamicCheckColor],
  });

  const boxBorderColor = boxAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [uncheckedColor, dynamicCheckColor],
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
              backgroundColor: boxBackgroundColor,
              borderColor: boxBorderColor,
              borderWidth: currentStyles.borderWidth,
              transform: [{ scale: boxScale }],
            },
            disabled && styles.checkboxDisabled,
            error && [styles.checkboxError, { borderColor: dynamicErrorColor }],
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
                error && [styles.titleError, { color: dynamicErrorColor }],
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
        <Text style={[styles.errorText, { color: dynamicErrorColor }]} testID={`${testID}-error`}>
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
    // color will be set inline
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
    marginLeft: 36, // Align with title text
  },
});

export default GlassCheckbox;
