import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import {
  GlassRadioProps,
  GlassRadioOption,
  getGlassFormStyles,
  GlassFormStylesResult,
  GlassVariant,
} from './FormTypes';

// Separate component for individual radio options to properly use hooks
interface RadioOptionProps {
  option: GlassRadioOption;
  index: number;
  isSelected: boolean;
  config: {
    radioSize: number;
    dotSize: number;
    fontSize: number;
    spacing: number;
  };
  selectedColor: string;
  unselectedColor: string;
  currentStyles: GlassFormStylesResult;
  error: boolean;
  disabled: boolean;
  onPress: (option: GlassRadioOption) => void;
  testID?: string;
}

const RadioOption: React.FC<RadioOptionProps> = ({
  option,
  index,
  isSelected,
  config,
  selectedColor,
  unselectedColor,
  currentStyles,
  error,
  disabled,
  onPress,
  testID,
}) => {
  const isDisabled = disabled || option.disabled;
  const key = `${option.value}`;

  // Create animation values for this specific option
  const dotOpacity = useSharedValue(isSelected ? 1 : 0);
  const dotScale = useSharedValue(isSelected ? 1 : 0);

  // Animate when selection changes
  React.useEffect(() => {
    dotOpacity.value = withSpring(isSelected ? 1 : 0, {
      damping: 15,
      stiffness: 150,
    });
    dotScale.value = withSpring(isSelected ? 1 : 0, {
      damping: 12,
      stiffness: 200,
    });
  }, [isSelected, dotOpacity, dotScale]);

  const animatedDotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
    transform: [{ scale: dotScale.value }],
  }));

  return (
    <TouchableOpacity
      key={key}
      style={[
        styles.radioOption,
        styles.radioOptionLayout,
        isDisabled ? styles.disabledOption : styles.enabledOption,
      ]}
      onPress={() => onPress(option)}
      disabled={isDisabled}
      activeOpacity={0.7}
      testID={`${testID}-option-${index}`}
    >
      {/* Radio Circle */}
      <View
        style={[
          styles.radioCircle,
          {
            width: config.radioSize,
            height: config.radioSize,
            borderRadius: config.radioSize / 2,
            borderColor: isSelected ? selectedColor : unselectedColor,
            borderWidth: currentStyles.borderWidth,
            backgroundColor: currentStyles.baseBackground,
          },
          error && styles.radioError,
        ]}
      >
        {/* Selected Dot */}
        <Animated.View
          style={[
            styles.radioDot,
            {
              width: config.dotSize * 0.6,
              height: config.dotSize * 0.6,
              borderRadius: (config.dotSize * 0.6) / 2,
              backgroundColor: selectedColor,
            },
            animatedDotStyle,
          ]}
        />
      </View>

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
  const currentStyles = getGlassFormStyles(
    false,
    error,
    disabled,
    variant as GlassVariant
  );

  const handlePress = (option: GlassRadioOption) => {
    if (disabled || option.disabled) {
      return;
    }
    onValueChange(option.value);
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
        {options.map((option, index) => (
          <RadioOption
            key={`${option.value}`}
            option={option}
            index={index}
            isSelected={selectedValue === option.value}
            config={config}
            selectedColor={selectedColor}
            unselectedColor={unselectedColor}
            currentStyles={currentStyles}
            error={error}
            disabled={disabled}
            onPress={handlePress}
            testID={testID}
          />
        ))}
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
