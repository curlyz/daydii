import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { GlassSliderProps, getGlassFormStyles } from './GlassFormTypes';

const { width: screenWidth } = Dimensions.get('window');

const GlassSlider: React.FC<GlassSliderProps> = ({
  value,
  onValueChange,
  minimumValue = 0,
  maximumValue = 100,
  step = 1,
  variant = 'default',

  disabled = false,
  error = false,
  errorMessage,
  label,
  thumbColor = '#FFFFFF',
  minimumTrackColor = '#30D158',
  maximumTrackColor = 'rgba(255, 255, 255, 0.1)',
  showLabels = true,
  formatLabel,
  style,
  testID,
}) => {
  const [trackWidth, setTrackWidth] = useState(screenWidth - 64);
  const [isDragging, setIsDragging] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const thumbOpacity = useRef(new Animated.Value(1)).current;

  const currentStyles = getGlassFormStyles(
    isDragging,
    error,
    disabled,
    variant
  );

  // Calculate position based on value
  const getPositionFromValue = React.useCallback(
    (val: number) => {
      const percentage = (val - minimumValue) / (maximumValue - minimumValue);
      return percentage * trackWidth;
    },
    [minimumValue, maximumValue, trackWidth]
  );

  // Calculate value based on position
  const getValueFromPosition = React.useCallback(
    (position: number) => {
      const percentage = Math.max(0, Math.min(1, position / trackWidth));
      const rawValue =
        minimumValue + percentage * (maximumValue - minimumValue);

      // Apply step rounding
      if (step > 0) {
        return Math.round(rawValue / step) * step;
      }
      return rawValue;
    },
    [minimumValue, maximumValue, trackWidth, step]
  );

  // Update thumb position when value changes
  React.useEffect(() => {
    const position = getPositionFromValue(value);
    Animated.timing(translateX, {
      toValue: position,
      duration: isDragging ? 0 : 150,
      useNativeDriver: true,
    }).start();
  }, [value, isDragging, translateX, getPositionFromValue]);

  // PanResponder for handling touch gestures
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled,
      onMoveShouldSetPanResponder: () => !disabled,

      onPanResponderGrant: () => {
        setIsDragging(true);

        // Scale animation for touch feedback
        Animated.parallel([
          Animated.timing(scaleAnimation, {
            toValue: 1.2,
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(thumbOpacity, {
            toValue: 0.9,
            duration: 100,
            useNativeDriver: true,
          }),
        ]).start();
      },

      onPanResponderMove: (_, gestureState) => {
        const currentPosition = getPositionFromValue(value);
        const newPosition = Math.max(
          0,
          Math.min(trackWidth, currentPosition + gestureState.dx)
        );
        const newValue = getValueFromPosition(newPosition);

        if (newValue !== value && onValueChange) {
          onValueChange(newValue);
        }
      },

      onPanResponderRelease: (_, gestureState) => {
        setIsDragging(false);

        // Final value calculation
        const finalPosition = getPositionFromValue(value) + gestureState.dx;
        const finalValue = getValueFromPosition(
          Math.max(0, Math.min(trackWidth, finalPosition))
        );

        if (finalValue !== value && onValueChange) {
          onValueChange(finalValue);
        }

        // Reset scale and opacity
        Animated.parallel([
          Animated.timing(scaleAnimation, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(thumbOpacity, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
      },
    })
  ).current;

  const onTrackLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    setTrackWidth(width - 24); // Account for thumb size
  };

  const formatValue = (val: number) => {
    if (formatLabel) {
      return formatLabel(val);
    }
    return step < 1 ? val.toFixed(1) : val.toString();
  };

  const thumbPosition = getPositionFromValue(value);
  const trackFillWidth = (thumbPosition / trackWidth) * 100;

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Label */}
      {label && (
        <View style={styles.labelContainer}>
          <Text
            style={[
              styles.label,
              disabled && styles.labelDisabled,
              error && styles.labelError,
            ]}
          >
            {label}
          </Text>
          <Text
            style={[
              styles.valueLabel,
              disabled && styles.valueLabelDisabled,
              isDragging && styles.valueLabelActive,
            ]}
          >
            {formatValue(value)}
          </Text>
        </View>
      )}

      {/* Slider Container */}
      <View style={styles.sliderContainer}>
        {/* Min Label */}
        {showLabels && (
          <Text
            style={[styles.rangeLabel, disabled && styles.rangeLabelDisabled]}
          >
            {formatValue(minimumValue)}
          </Text>
        )}

        {/* Track Container */}
        <View style={styles.trackContainer} onLayout={onTrackLayout}>
          {/* Background Track */}
          <View
            style={[
              styles.track,
              {
                backgroundColor: maximumTrackColor,
                borderColor: currentStyles.baseBorder,
                borderWidth: currentStyles.borderWidth,
              },
              disabled && styles.trackDisabled,
              error && styles.trackError,
            ]}
          />

          {/* Progress Track */}
          <View
            style={[
              styles.progressTrack,
              {
                width: `${trackFillWidth}%`,
                backgroundColor: minimumTrackColor,
              },
              disabled && styles.progressTrackDisabled,
            ]}
          />

          {/* Thumb */}
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.thumb,
              {
                backgroundColor: thumbColor,
                borderColor: currentStyles.baseBorder,
                left: thumbPosition,
                transform: [{ scale: scaleAnimation }],
                opacity: thumbOpacity,
              },
              disabled && styles.thumbDisabled,
              isDragging && styles.thumbActive,
            ]}
          />

          {/* Value Bubble (shown during drag) */}
          {isDragging && (
            <Animated.View
              style={[
                styles.valueBubble,
                {
                  left: thumbPosition - 20,
                },
              ]}
            >
              <Text style={styles.valueBubbleText}>{formatValue(value)}</Text>
            </Animated.View>
          )}
        </View>

        {/* Max Label */}
        {showLabels && (
          <Text
            style={[styles.rangeLabel, disabled && styles.rangeLabelDisabled]}
          >
            {formatValue(maximumValue)}
          </Text>
        )}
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
    marginVertical: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  labelDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  labelError: {
    color: '#FF3B30',
  },
  valueLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#30D158',
  },
  valueLabelDisabled: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  valueLabelActive: {
    color: '#30D158',
    fontSize: 18,
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '500',
    minWidth: 32,
    textAlign: 'center',
  },
  rangeLabelDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  trackContainer: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    marginHorizontal: 16,
    position: 'relative',
  },
  track: {
    height: 6,
    borderRadius: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  trackDisabled: {
    opacity: 0.5,
  },
  trackError: {
    borderColor: '#FF3B30',
    borderWidth: 1,
  },
  progressTrack: {
    position: 'absolute',
    height: 6,
    borderRadius: 3,
    shadowColor: '#30D158',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  progressTrackDisabled: {
    opacity: 0.5,
    shadowOpacity: 0.1,
  },
  thumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    top: -9,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  thumbDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    shadowOpacity: 0.1,
  },
  thumbActive: {
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  valueBubble: {
    position: 'absolute',
    top: -40,
    width: 40,
    height: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  valueBubbleText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
    marginTop: 8,
  },
});

export default GlassSlider;
