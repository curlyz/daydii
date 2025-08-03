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
  interpolateColor,
} from 'react-native-reanimated';
import {
  GlassTextAreaProps,
  getGlassFormStyles,
  GlassVariant,
} from './FormTypes';

const GlassTextArea: React.FC<GlassTextAreaProps> = ({
  label,
  error = false,
  errorMessage,
  disabled = false,
  variant = 'default' as GlassVariant,

  floatingLabel = true,
  showClearButton = true,
  rightIcon,
  characterLimit,
  showCharacterCount = true,
  minHeight = 100,
  maxHeight = 200,
  autoExpand = true,
  rows = 4,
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
  const [inputHeight, setInputHeight] = useState(minHeight);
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

  // Handle auto-expanding height
  const handleContentSizeChange = (event: {
    nativeEvent: { contentSize: { height: number } };
  }) => {
    if (autoExpand) {
      const { height } = event.nativeEvent.contentSize;
      const newHeight = Math.max(minHeight, Math.min(maxHeight, height + 20));
      setInputHeight(newHeight);
    }
  };

  const currentStyles = getGlassFormStyles(isFocused, error, disabled, variant);

  const animatedLabelStyle = useAnimatedStyle(() => {
    const fontSize = interpolate(labelAnimation.value, [0, 1], [16, 12]);
    const color = interpolateColor(
      labelAnimation.value,
      [0, 1],
      [currentStyles.placeholderColor!, currentStyles.labelColor!]
    );

    return {
      fontSize,
      color,
    };
  });

  const showClear = showClearButton && inputValue.length > 0 && !disabled;
  const characterCount = characterLimit ? inputValue.length : inputValue.length;
  const isNearLimit = characterLimit && characterCount >= characterLimit * 0.9;
  const isAtLimit = characterLimit && characterCount >= characterLimit;

  // Calculate line count for display
  const lineCount = inputValue.split('\n').length;

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      {/* Static Label (when not floating) */}
      {label && !floatingLabel && (
        <Text style={[styles.staticLabel, labelStyle]}>{label}</Text>
      )}

      {/* TextArea Container */}
      <View
        style={[
          styles.textAreaContainer,
          {
            backgroundColor: currentStyles.baseBackground,
            borderColor: currentStyles.baseBorder,
            borderRadius: currentStyles.borderRadius,
            borderWidth: currentStyles.borderWidth,
            minHeight: autoExpand ? minHeight : minHeight,
            height: autoExpand ? inputHeight : undefined,
          },
          disabled && styles.disabled,
          style,
        ]}
      >
        {/* Header Row - Label and Clear Button */}
        <View style={styles.headerRow}>
          {/* Floating Label */}
          {label && floatingLabel && (
            <Animated.View pointerEvents="none">
              <Animated.Text
                style={[styles.floatingLabel, animatedLabelStyle, labelStyle]}
              >
                {label}
                {textInputProps.required && (
                  <Text style={styles.required}> *</Text>
                )}
              </Animated.Text>
            </Animated.View>
          )}

          {/* Header Right Icons */}
          <View style={styles.headerRightContainer}>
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

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          style={[
            styles.textInput,
            {
              color: currentStyles.textColor,
              height: autoExpand ? inputHeight - 60 : undefined,
            },
            floatingLabel && label ? styles.paddingTop8 : styles.paddingTop12,
            inputStyle,
          ]}
          value={inputValue}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onContentSizeChange={handleContentSizeChange}
          placeholder={floatingLabel ? undefined : placeholder}
          placeholderTextColor={currentStyles.placeholderColor}
          editable={!disabled}
          multiline={true}
          numberOfLines={autoExpand ? undefined : rows}
          textAlignVertical="top"
          scrollEnabled={!autoExpand}
          {...textInputProps}
        />
      </View>

      {/* Bottom Row - Error Message, Stats, and Character Count */}
      <View style={styles.bottomRow}>
        {/* Error Message */}
        {error && errorMessage ? (
          <Text
            style={[styles.errorText, errorStyle]}
            testID={`${testID}-error`}
          >
            {errorMessage}
          </Text>
        ) : (
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              Lines: {lineCount}
              {characterLimit &&
                ` • Words: ${
                  inputValue
                    .trim()
                    .split(/\s+/)
                    .filter(word => word.length > 0).length
                }`}
            </Text>
          </View>
        )}

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Character Count */}
        {showCharacterCount && (
          <Text
            style={[
              styles.characterCount,
              isNearLimit && styles.characterCountWarning,
              isAtLimit && styles.characterCountLimit,
            ]}
            testID={`${testID}-count`}
          >
            {characterLimit
              ? `${characterCount}/${characterLimit}`
              : characterCount}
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
  textAreaContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
    minHeight: 24,
  },
  floatingLabel: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  required: {
    color: '#FF3B30',
  },
  headerRightContainer: {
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
  textInput: {
    fontSize: 16,
    paddingVertical: 0,
    textAlignVertical: 'top',
    flex: 1,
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
    flex: 1,
  },
  statsContainer: {
    flex: 1,
  },
  statsText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '400',
  },
  spacer: {
    flex: 0,
    width: 8,
  },
  characterCount: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  characterCountWarning: {
    color: '#FF9F0A',
    fontWeight: '600',
  },
  characterCountLimit: {
    color: '#FF3B30',
    fontWeight: '700',
  },
  paddingTop8: {
    paddingTop: 8,
  },
  paddingTop12: {
    paddingTop: 12,
  },
});

export default GlassTextArea;
