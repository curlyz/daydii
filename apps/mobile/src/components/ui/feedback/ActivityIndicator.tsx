import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassDepth } from '../layout/Card';

export type ActivityIndicatorSize = 'small' | 'medium' | 'large';
export type ActivityIndicatorVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';
export type ActivityIndicatorType =
  | 'spinner'
  | 'dots'
  | 'pulse'
  | 'bounce'
  | 'fade';

export interface GlassActivityIndicatorProps {
  size?: ActivityIndicatorSize;
  variant?: ActivityIndicatorVariant;
  type?: ActivityIndicatorType;
  animating?: boolean;
  showLabel?: boolean;
  label?: string;
  depth?: GlassDepth;
  style?: ViewStyle;
  labelStyle?: TextStyle;
}

const VARIANT_CONFIG = {
  default: {
    colors: ['#8E8E93', '#6D6D70'],
    backgroundColor: 'rgba(142, 142, 147, 0.1)',
  },
  success: {
    colors: ['#30D158', '#10B981'],
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'],
    backgroundColor: 'rgba(255, 159, 10, 0.1)',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'],
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  info: {
    colors: ['#007AFF', '#34AADC'],
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
};

const SIZE_CONFIG = {
  small: {
    containerSize: 40,
    elementSize: 4,
    fontSize: 12,
    spacing: 6,
  },
  medium: {
    containerSize: 60,
    elementSize: 6,
    fontSize: 14,
    spacing: 8,
  },
  large: {
    containerSize: 80,
    elementSize: 8,
    fontSize: 16,
    spacing: 12,
  },
};

const GlassActivityIndicator: React.FC<GlassActivityIndicatorProps> = ({
  size = 'medium',
  variant = 'default',
  type = 'spinner',
  animating = true,
  showLabel = false,
  label,
  depth = 2,
  style,
  labelStyle,
}) => {
  const variantConfig = VARIANT_CONFIG[variant];
  const sizeConfig = SIZE_CONFIG[size];

  // All animation shared values at component level
  const spinValue = useSharedValue(0);
  const pulseValue = useSharedValue(0.7);
  const bounceValue = useSharedValue(0);
  const fadeValue = useSharedValue(0.3);

  // Dots animation shared values - array of 3 scale values
  const dotsScaleValue1 = useSharedValue(0.3);
  const dotsScaleValue2 = useSharedValue(0.3);
  const dotsScaleValue3 = useSharedValue(0.3);
  const dotsScaleValues = useMemo(
    () => [dotsScaleValue1, dotsScaleValue2, dotsScaleValue3],
    [dotsScaleValue1, dotsScaleValue2, dotsScaleValue3]
  );

  // Spinner animation effect
  useEffect(() => {
    if (type === 'spinner' && animating) {
      spinValue.value = withRepeat(
        withTiming(1, { duration: 1000 }),
        -1,
        false
      );
    } else if (type === 'spinner') {
      spinValue.value = withTiming(0, { duration: 200 });
    }

    // Cleanup function to stop infinite animation
    return () => {
      if (type === 'spinner') {
        spinValue.value = withTiming(0, { duration: 200 });
      }
    };
  }, [animating, type, spinValue]);

  // Dots animation effect
  useEffect(() => {
    if (type === 'dots' && animating) {
      dotsScaleValues.forEach((scaleValue, index) => {
        // Stagger the animations with delay
        const delay = index * 200;
        scaleValue.value = withRepeat(
          withSequence(
            withTiming(0.3, { duration: delay }),
            withTiming(1, { duration: 400 }),
            withTiming(0.3, { duration: 400 })
          ),
          -1,
          false
        );
      });
    } else if (type === 'dots') {
      dotsScaleValues.forEach(scaleValue => {
        scaleValue.value = withTiming(0.3, { duration: 200 });
      });
    }

    // Cleanup function to stop infinite animations
    return () => {
      if (type === 'dots') {
        dotsScaleValues.forEach(scaleValue => {
          scaleValue.value = withTiming(0.3, { duration: 200 });
        });
      }
    };
  }, [animating, type, dotsScaleValues]);

  // Pulse animation effect
  useEffect(() => {
    if (type === 'pulse' && animating) {
      pulseValue.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 800 }),
          withTiming(0.7, { duration: 800 })
        ),
        -1,
        false
      );
    } else if (type === 'pulse') {
      pulseValue.value = withTiming(0.7, { duration: 200 });
    }

    // Cleanup function to stop infinite animation
    return () => {
      if (type === 'pulse') {
        pulseValue.value = withTiming(0.7, { duration: 200 });
      }
    };
  }, [animating, type, pulseValue]);

  // Bounce animation effect
  useEffect(() => {
    if (type === 'bounce' && animating) {
      bounceValue.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(0, { duration: 600 })
        ),
        -1,
        false
      );
    } else if (type === 'bounce') {
      bounceValue.value = withTiming(0, { duration: 200 });
    }

    // Cleanup function to stop infinite animation
    return () => {
      if (type === 'bounce') {
        bounceValue.value = withTiming(0, { duration: 200 });
      }
    };
  }, [animating, type, bounceValue]);

  // Fade animation effect
  useEffect(() => {
    if (type === 'fade' && animating) {
      fadeValue.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1000 }),
          withTiming(0.3, { duration: 1000 })
        ),
        -1,
        false
      );
    } else if (type === 'fade') {
      fadeValue.value = withTiming(0.3, { duration: 200 });
    }

    // Cleanup function to stop infinite animation
    return () => {
      if (type === 'fade') {
        fadeValue.value = withTiming(0.3, { duration: 200 });
      }
    };
  }, [animating, type, fadeValue]);

  // All animated styles computed at component level
  const spinnerAnimatedStyle = useAnimatedStyle(() => {
    const rotate = interpolate(spinValue.value, [0, 1], [0, 360]);
    return {
      transform: [{ rotate: `${rotate}deg` }],
    };
  });

  const dotsAnimatedStyles = [
    useAnimatedStyle(() => ({
      transform: [{ scale: dotsScaleValues[0].value }],
    })),
    useAnimatedStyle(() => ({
      transform: [{ scale: dotsScaleValues[1].value }],
    })),
    useAnimatedStyle(() => ({
      transform: [{ scale: dotsScaleValues[2].value }],
    })),
  ];

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseValue.value }],
  }));

  const bounceAnimatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      bounceValue.value,
      [0, 1],
      [0, -sizeConfig.spacing]
    );
    return { transform: [{ translateY }] };
  });

  const fadeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fadeValue.value,
  }));

  const renderSpinner = () => {
    return (
      <Animated.View
        style={[
          styles.spinner,
          {
            width: sizeConfig.containerSize,
            height: sizeConfig.containerSize,
          },
          spinnerAnimatedStyle,
        ]}
      >
        <LinearGradient
          colors={
            [
              variantConfig.colors[0] || '#8E8E93',
              variantConfig.colors[1] || '#6D6D70',
              'transparent',
            ] as const
          }
          style={[
            styles.spinnerGradient,
            {
              width: sizeConfig.containerSize,
              height: sizeConfig.containerSize,
              borderRadius: sizeConfig.containerSize / 2,
              borderWidth: sizeConfig.elementSize,
            },
          ]}
        />
      </Animated.View>
    );
  };

  const renderDots = () => {
    const dots = [0, 1, 2].map(index => {
      return (
        <Animated.View
          key={index}
          style={[
            styles.dot,
            {
              width: sizeConfig.elementSize * 2,
              height: sizeConfig.elementSize * 2,
              borderRadius: sizeConfig.elementSize,
              marginHorizontal: sizeConfig.spacing / 2,
            },
            dotsAnimatedStyles[index],
          ]}
        >
          <LinearGradient
            colors={
              variantConfig.colors as unknown as readonly [string, string]
            }
            style={[
              styles.dotGradient,
              {
                width: sizeConfig.elementSize * 2,
                height: sizeConfig.elementSize * 2,
                borderRadius: sizeConfig.elementSize,
              },
            ]}
          />
        </Animated.View>
      );
    });

    return <View style={styles.dotsContainer}>{dots}</View>;
  };

  const renderPulse = () => {
    return (
      <Animated.View
        style={[
          styles.pulse,
          {
            width: sizeConfig.containerSize,
            height: sizeConfig.containerSize,
            borderRadius: sizeConfig.containerSize / 2,
          },
          pulseAnimatedStyle,
        ]}
      >
        <LinearGradient
          colors={variantConfig.colors as unknown as readonly [string, string]}
          style={[
            styles.pulseGradient,
            {
              width: sizeConfig.containerSize,
              height: sizeConfig.containerSize,
              borderRadius: sizeConfig.containerSize / 2,
            },
          ]}
        />
      </Animated.View>
    );
  };

  const renderBounce = () => {
    return (
      <Animated.View style={[styles.bounce, bounceAnimatedStyle]}>
        <LinearGradient
          colors={variantConfig.colors as unknown as readonly [string, string]}
          style={[
            styles.bounceGradient,
            {
              width: sizeConfig.elementSize * 3,
              height: sizeConfig.elementSize * 3,
              borderRadius: (sizeConfig.elementSize * 3) / 2,
            },
          ]}
        />
      </Animated.View>
    );
  };

  const renderFade = () => {
    return (
      <Animated.View style={[styles.fade, fadeAnimatedStyle]}>
        <LinearGradient
          colors={variantConfig.colors as unknown as readonly [string, string]}
          style={[
            styles.fadeGradient,
            {
              width: sizeConfig.containerSize,
              height: sizeConfig.containerSize,
              borderRadius: sizeConfig.containerSize / 2,
            },
          ]}
        />
      </Animated.View>
    );
  };

  const renderIndicator = () => {
    switch (type) {
      case 'spinner':
        return renderSpinner();
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'bounce':
        return renderBounce();
      case 'fade':
        return renderFade();
      default:
        // Ensure all code paths return a value
        return renderSpinner();
    }
  };

  if (!animating && type !== 'fade') {
    return null;
  }

  return (
    <GlassCard
      depth={depth}
      style={StyleSheet.flatten([
        styles.container,
        {
          backgroundColor: variantConfig.backgroundColor,
          paddingHorizontal: sizeConfig.spacing * 2,
          paddingVertical: sizeConfig.spacing * 1.5,
        },
        style,
      ])}
    >
      <View style={styles.content}>
        {renderIndicator()}

        {showLabel && label && (
          <Text
            style={[
              styles.label,
              {
                fontSize: sizeConfig.fontSize,
                marginTop: sizeConfig.spacing,
              },
              labelStyle,
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    </GlassCard>
  );
};

// Specialized activity indicators
export const GlassLoader: React.FC<
  Omit<GlassActivityIndicatorProps, 'type'>
> = props => <GlassActivityIndicator {...props} type="spinner" />;

export const GlassLoadingDots: React.FC<
  Omit<GlassActivityIndicatorProps, 'type'>
> = props => <GlassActivityIndicator {...props} type="dots" />;

export const GlassPulseIndicator: React.FC<
  Omit<GlassActivityIndicatorProps, 'type'>
> = props => <GlassActivityIndicator {...props} type="pulse" />;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerGradient: {
    borderColor: 'transparent',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotGradient: {
    // Styles applied inline
  },
  pulse: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseGradient: {
    // Styles applied inline
  },
  bounce: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bounceGradient: {
    // Styles applied inline
  },
  fade: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fadeGradient: {
    // Styles applied inline
  },
  label: {
    textAlign: 'center',
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
});

export default GlassActivityIndicator;
