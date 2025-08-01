import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Haptics,
  Platform,
} from 'react-native';
import { GlassSwitchProps, getGlassFormStyles } from './GlassFormTypes';

const GlassSwitch: React.FC<GlassSwitchProps> = ({
  value,
  onValueChange,
  size = 'medium',
  variant = 'default',
  depth = 2,
  disabled = false,
  error = false,
  errorMessage,
  label,
  activeColor = '#30D158',
  inactiveColor = 'rgba(255, 255, 255, 0.2)',
  thumbColor = '#FFFFFF',
  animated = true,
  style,
  testID,
}) => {
  const thumbAnimation = useRef(new Animated.Value(value ? 1 : 0)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const backgroundAnimation = useRef(new Animated.Value(value ? 1 : 0)).current;

  // Size configurations
  const sizeConfig = {
    small: {
      trackWidth: 40,
      trackHeight: 24,
      thumbSize: 20,
      padding: 2,
    },
    medium: {
      trackWidth: 52,
      trackHeight: 32,
      thumbSize: 28,
      padding: 2,
    },
    large: {
      trackWidth: 64,
      trackHeight: 40,
      thumbSize: 36,
      padding: 2,
    },
  };

  const config = sizeConfig[size];
  const thumbTravel = config.trackWidth - config.thumbSize - config.padding * 2;

  // Animate switch state changes
  useEffect(() => {
    if (animated) {
      Animated.parallel([
        Animated.spring(thumbAnimation, {
          toValue: value ? 1 : 0,
          useNativeDriver: true,
          bounciness: 8,
          speed: 12,
        }),
        Animated.timing(backgroundAnimation, {
          toValue: value ? 1 : 0,
          duration: 150,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      thumbAnimation.setValue(value ? 1 : 0);
      backgroundAnimation.setValue(value ? 1 : 0);
    }
  }, [value, animated, thumbAnimation, backgroundAnimation]);

  const handlePress = () => {
    if (disabled) return;

    // Haptic feedback
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync?.();
    }

    // Scale animation for press feedback
    Animated.sequence([
      Animated.timing(scaleAnimation, {
        toValue: 0.95,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnimation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onValueChange(!value);
  };

  const currentStyles = getGlassFormStyles(false, error, disabled, variant);

  // Animated styles
  const thumbTranslateX = thumbAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, thumbTravel],
  });

  const trackBackgroundColor = backgroundAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [inactiveColor, activeColor],
  });

  const thumbShadowOpacity = thumbAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.2, 0.4],
  });

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Label */}
      {label && (
        <Text
          style={[
            styles.label,
            disabled && styles.labelDisabled,
            error && styles.labelError,
          ]}
        >
          {label}
        </Text>
      )}

      {/* Switch Container */}
      <View style={styles.switchContainer}>
        <Animated.View
          style={[
            styles.track,
            {
              width: config.trackWidth,
              height: config.trackHeight,
              borderRadius: config.trackHeight / 2,
              backgroundColor: trackBackgroundColor,
              borderColor: currentStyles.baseBorder,
              borderWidth: currentStyles.borderWidth,
            },
            disabled && styles.trackDisabled,
            error && styles.trackError,
            { transform: [{ scale: scaleAnimation }] },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handlePress}
            disabled={disabled}
            style={[
              styles.touchArea,
              {
                width: config.trackWidth,
                height: config.trackHeight,
                borderRadius: config.trackHeight / 2,
              },
            ]}
            testID={`${testID}-touch`}
          >
            {/* Thumb */}
            <Animated.View
              style={[
                styles.thumb,
                {
                  width: config.thumbSize,
                  height: config.thumbSize,
                  borderRadius: config.thumbSize / 2,
                  backgroundColor: thumbColor,
                  left: config.padding,
                  shadowOpacity: thumbShadowOpacity,
                  transform: [{ translateX: thumbTranslateX }],
                },
                disabled && styles.thumbDisabled,
              ]}
            />
          </TouchableOpacity>
        </Animated.View>

        {/* State Indicator */}
        <View style={styles.stateIndicator}>
          <Text
            style={[
              styles.stateText,
              disabled && styles.stateTextDisabled,
              value && styles.stateTextActive,
            ]}
          >
            {value ? 'ON' : 'OFF'}
          </Text>
        </View>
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
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  labelDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  labelError: {
    color: '#FF3B30',
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  trackDisabled: {
    opacity: 0.5,
    shadowOpacity: 0.1,
  },
  trackError: {
    borderColor: '#FF3B30',
    borderWidth: 2,
  },
  touchArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  thumbDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    shadowOpacity: 0.1,
  },
  stateIndicator: {
    marginLeft: 16,
    minWidth: 32,
  },
  stateText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 0.5,
  },
  stateTextDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  stateTextActive: {
    color: '#30D158',
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: '500',
    marginTop: 4,
  },
});

export default GlassSwitch;
