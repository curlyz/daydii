import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  GlassRadioProps,
  GlassRadioOption,
  getGlassFormStyles,
} from './GlassFormTypes';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

// Radio Dot Component
const RadioDot: React.FC<{
  selected: boolean;
  size: number;
  color: string;
  opacity: Animated.AnimatedValue;
  scale: Animated.AnimatedValue;
}> = ({ size, color, opacity, scale }) => (
  <AnimatedView
    style={[
      styles.radioDot,
      {
        width: size * 0.6,
        height: size * 0.6,
        borderRadius: (size * 0.6) / 2,
        backgroundColor: color,
        opacity,
        transform: [{ scale }],
      },
    ]}
  />
);

const GlassRadio: React.FC<GlassRadioProps> = ({
  options,
  selectedValue,
  onValueChange,
  direction = 'column',
  size = 'medium',
  variant = 'default',

  disabled = false,
  error = false,
  errorMessage,
  label,
  selectedColor = '#30D158',
  unselectedColor = 'rgba(255, 255, 255, 0.3)',
  spacing = 16,
  style,
  testID,
}) => {
  // Size configurations
  const sizeConfig = {
    small: {
      radioSize: 18,
      dotSize: 10,
      fontSize: 14,
      spacing: 12,
    },
    medium: {
      radioSize: 22,
      dotSize: 12,
      fontSize: 16,
      spacing: 16,
    },
    large: {
      radioSize: 26,
      dotSize: 14,
      fontSize: 18,
      spacing: 20,
    },
  };

  const config = sizeConfig[size];
  const currentStyles = getGlassFormStyles(false, error, disabled, variant);

  // Animation refs for each option
  const animationRefs = useRef<{
    [key: string]: {
      dotOpacity: Animated.Value;
      dotScale: Animated.Value;
      radioScale: Animated.Value;
    };
  }>({});

  // Initialize animations for each option
  useEffect(() => {
    options.forEach(option => {
      const key = `${option.value}`;
      if (!animationRefs.current[key]) {
        const isSelected = selectedValue === option.value;
        animationRefs.current[key] = {
          dotOpacity: new Animated.Value(isSelected ? 1 : 0),
          dotScale: new Animated.Value(isSelected ? 1 : 0),
          radioScale: new Animated.Value(1),
        };
      }
    });
  }, [options, selectedValue]);

  // Animate selection changes
  useEffect(() => {
    options.forEach(option => {
      const key = `${option.value}`;
      const animations = animationRefs.current[key];
      if (!animations) return;

      const isSelected = selectedValue === option.value;

      Animated.parallel([
        Animated.spring(animations.dotOpacity, {
          toValue: isSelected ? 1 : 0,
          useNativeDriver: true,
          bounciness: 8,
          speed: 12,
        }),
        Animated.spring(animations.dotScale, {
          toValue: isSelected ? 1 : 0,
          useNativeDriver: true,
          bounciness: 12,
          speed: 14,
        }),
      ]).start();
    });
  }, [selectedValue, options]);

  const handlePress = (option: GlassRadioOption) => {
    if (disabled || option.disabled) return;

    // Bounce animation for press feedback
    const key = `${option.value}`;
    const animations = animationRefs.current[key];
    if (animations) {
      Animated.sequence([
        Animated.timing(animations.radioScale, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(animations.radioScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }

    onValueChange(option.value);
  };

  const renderRadioOption = (option: GlassRadioOption, index: number) => {
    const isSelected = selectedValue === option.value;
    const isDisabled = disabled || option.disabled;
    const key = `${option.value}`;
    const animations = animationRefs.current[key];

    if (!animations) return null;

    return (
      <TouchableOpacity
        key={key}
        style={[
          styles.radioOption,
          styles.radioOptionLayout,
          isDisabled ? styles.disabledOption : styles.enabledOption,
        ]}
        onPress={() => handlePress(option)}
        disabled={isDisabled}
        activeOpacity={0.7}
        testID={`${testID}-option-${index}`}
      >
        {/* Radio Circle */}
        <AnimatedView
          style={[
            styles.radioCircle,
            {
              width: config.radioSize,
              height: config.radioSize,
              borderRadius: config.radioSize / 2,
              borderColor: isSelected ? selectedColor : unselectedColor,
              borderWidth: currentStyles.borderWidth,
              backgroundColor: currentStyles.baseBackground,
              transform: [{ scale: animations.radioScale }],
            },
            error && styles.radioError,
          ]}
        >
          {/* Selected Dot */}
          <RadioDot
            selected={isSelected}
            size={config.dotSize}
            color={selectedColor}
            opacity={animations.dotOpacity}
            scale={animations.dotScale}
          />
        </AnimatedView>

        {/* Option Label */}
        <View
          style={[styles.optionLabelContainer, { marginLeft: config.spacing }]}
        >
          <Text
            style={[
              styles.optionLabel,
              {
                fontSize: config.fontSize,
                color: currentStyles.textColor,
              },
              isDisabled && styles.optionLabelDisabled,
              error && styles.optionLabelError,
            ]}
          >
            {option.label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Label */}
      {label && (
        <Text
          style={[
            styles.groupLabel,
            {
              fontSize: config.fontSize + 2,
              color: currentStyles.labelColor,
            },
            disabled && styles.groupLabelDisabled,
            error && styles.groupLabelError,
          ]}
        >
          {label}
        </Text>
      )}

      {/* Radio Options */}
      <View
        style={[
          styles.optionsContainer,
          {
            flexDirection: direction,
            gap: spacing,
          },
          direction === 'row' && styles.optionsRow,
        ]}
      >
        {options.map((option, index) => renderRadioOption(option, index))}
      </View>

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
  groupLabel: {
    fontWeight: '600',
    marginBottom: 12,
  },
  groupLabelDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  groupLabelError: {
    color: '#FF3B30',
  },
  optionsContainer: {
    alignItems: 'flex-start',
  },
  optionsRow: {
    flexWrap: 'wrap',
  },
  radioOption: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  radioCircle: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  radioError: {
    borderColor: '#FF3B30',
    borderWidth: 2,
  },
  radioDot: {
    position: 'absolute',
    shadowColor: '#30D158',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  optionLabelContainer: {
    flex: 1,
  },
  optionLabel: {
    fontWeight: '500',
    lineHeight: 22,
    ...Platform.select({
      ios: {
        fontFamily: 'System',
      },
      android: {
        fontFamily: 'Roboto',
      },
    }),
  },
  optionLabelDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  optionLabelError: {
    color: '#FF3B30',
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
    marginTop: 8,
    marginLeft: 4,
  },
  radioOptionLayout: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  disabledOption: {
    opacity: 0.5,
  },
  enabledOption: {
    opacity: 1,
  },
});

export default GlassRadio;
