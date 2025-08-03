import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { GlassInputProps, getGlassFormStyles, GlassVariant } from './FormTypes';

const GlassTextInput: React.FC<GlassInputProps> = ({
  label,
  error = false,
  errorMessage,
  disabled = false,
  variant = 'default' as GlassVariant,

  floatingLabel = true,
  showClearButton = true,
  leftIcon,
  rightIcon,
  characterLimit,
  showCharacterCount = false,
  style,
  containerStyle,
  inputStyle,
  labelStyle,
  errorStyle,
  value = '',
  onChangeText,
  placeholder,
  testID,
  ...textInputProps
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const labelAnimation = useSharedValue(value ? 1 : 0);
  const inputRef = useRef<TextInput>(null);

  // Update internal value when prop changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Animate label position
  useEffect(() => {
    const shouldFloat = isFocused || inputValue.length > 0;
    labelAnimation.value = withTiming(shouldFloat ? 1 : 0, {
      duration: 200,
    });
  }, [isFocused, inputValue, labelAnimation]);

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleChangeText = (text: string) => {
    // Apply character limit if specified
    const limitedText = characterLimit ? text.slice(0, characterLimit) : text;
    setInputValue(limitedText);
    onChangeText?.(limitedText);
  };

  const handleClear = () => {
    setInputValue('');
    onChangeText?.('');
    inputRef.current?.focus();
  };

  const currentStyles = getGlassFormStyles(isFocused, error, disabled, variant);

  const animatedLabelStyle = useAnimatedStyle(() => {
    const top = interpolate(
      labelAnimation.value,
      [0, 1],
      [floatingLabel ? 16 : 8, -8]
    );

    const fontSize = interpolate(labelAnimation.value, [0, 1], [16, 12]);

    return {
      top,
      fontSize,
    };
  });

  // For color, we'll use a simpler approach since color interpolation in reanimated v3 is complex
  const labelColor =
    isFocused || inputValue.length > 0
      ? currentStyles.labelColor
      : currentStyles.placeholderColor;

  const showClear = showClearButton && inputValue.length > 0 && !disabled;
  const characterCount = characterLimit ? inputValue.length : 0;

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      {/* Static Label (when not floating) */}
      {label && !floatingLabel && (
        <Text style={[styles.staticLabel, labelStyle]}>{label}</Text>
      )}

      {/* Input Container */}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: currentStyles.baseBackground,
            borderColor: currentStyles.baseBorder,
            borderRadius: currentStyles.borderRadius,
            borderWidth: currentStyles.borderWidth,
            minHeight: currentStyles.minHeight,
          },
          disabled && styles.disabled,
          style,
        ]}
      >
        {/* Left Icon */}
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

        {/* Input Field Container */}
        <View style={styles.inputWrapper}>
          {/* Floating Label */}
          {label && floatingLabel && (
            <Animated.View pointerEvents="none">
              <Animated.Text
                style={[
                  styles.floatingLabel,
                  animatedLabelStyle,
                  {
                    color: labelColor,
                  },
                  labelStyle,
                ]}
              >
                {label}
                {textInputProps.required && (
                  <Text style={styles.required}> *</Text>
                )}
              </Animated.Text>
            </Animated.View>
          )}

          {/* Text Input */}
          <TextInput
            ref={inputRef}
            style={[
              styles.textInput,
              {
                color: currentStyles.textColor,
              },
              floatingLabel && label
                ? styles.paddingTop20
                : styles.paddingTop12,
              inputStyle,
            ]}
            value={inputValue}
            onChangeText={handleChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={floatingLabel ? undefined : placeholder}
            placeholderTextColor={currentStyles.placeholderColor}
            editable={!disabled}
            {...textInputProps}
          />
        </View>

        {/* Right Icons Container */}
        <View style={styles.rightContainer}>
          {/* Clear Button */}
          {showClear && (
            <TouchableOpacity
              onPress={handleClear}
              style={styles.clearButton}
              testID={`${testID}-clear`}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}

          {/* Right Icon */}
          {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
        </View>
      </View>

      {/* Bottom Row - Error Message and Character Count */}
      <View style={styles.bottomRow}>
        {/* Error Message */}
        {error && errorMessage && (
          <Text
            style={[styles.errorText, errorStyle]}
            testID={`${testID}-error`}
          >
            {errorMessage}
          </Text>
        )}

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Character Count */}
        {showCharacterCount && characterLimit && (
          <Text
            style={[
              styles.characterCount,
              characterCount >= characterLimit && styles.characterCountLimit,
            ]}
            testID={`${testID}-count`}
          >
            {characterCount}/{characterLimit}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  staticLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  leftIcon: {
    marginRight: 12,
  },
  inputWrapper: {
    flex: 1,
    position: 'relative',
  },
  floatingLabel: {
    position: 'absolute',
    left: 0,
    fontSize: 16,
    fontWeight: '500',
    zIndex: 1,
  },
  required: {
    color: '#FF3B30',
  },
  textInput: {
    fontSize: 16,
    paddingVertical: 12,
    paddingBottom: 8,
    minHeight: 24,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  rightIcon: {
    marginLeft: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    minHeight: 20,
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
  },
  spacer: {
    flex: 1,
  },
  characterCount: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  characterCountLimit: {
    color: '#FF9F0A',
    fontWeight: '600',
  },
  paddingTop20: {
    paddingTop: 20,
  },
  paddingTop12: {
    paddingTop: 12,
  },
});

export default GlassTextInput;
