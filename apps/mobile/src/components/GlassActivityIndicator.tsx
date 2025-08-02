import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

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

  // All animation refs at component level
  const spinValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(0.7)).current;
  const bounceValue = useRef(new Animated.Value(0)).current;
  const fadeValue = useRef(new Animated.Value(0.3)).current;

  // Dots animation refs - array of 3 scale values
  const dotsScaleValues = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
  ]).current;

  // Spinner animation effect
  useEffect(() => {
    if (type === 'spinner' && animating) {
      const spinAnimation = Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      );
      spinAnimation.start();
      return () => spinAnimation.stop();
    } else if (type === 'spinner') {
      spinValue.setValue(0);
    }
    return undefined;
  }, [animating, type, spinValue]);

  // Dots animation effect
  useEffect(() => {
    if (type === 'dots' && animating) {
      const animations = dotsScaleValues.map((scaleValue, index) => {
        const dotAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(scaleValue, {
              toValue: 1,
              duration: 400,
              useNativeDriver: true,
            }),
            Animated.timing(scaleValue, {
              toValue: 0.3,
              duration: 400,
              useNativeDriver: true,
            }),
          ])
        );

        // Stagger the animations
        setTimeout(() => {
          dotAnimation.start();
        }, index * 200);

        return dotAnimation;
      });

      return () => {
        animations.forEach(animation => animation.stop());
      };
    } else if (type === 'dots') {
      dotsScaleValues.forEach(scaleValue => scaleValue.setValue(0.3));
    }
    return undefined;
  }, [animating, type, dotsScaleValues]);

  // Pulse animation effect
  useEffect(() => {
    if (type === 'pulse' && animating) {
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseValue, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseValue, {
            toValue: 0.7,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();
      return () => pulseAnimation.stop();
    } else if (type === 'pulse') {
      pulseValue.setValue(0.7);
    }
    return undefined;
  }, [animating, type, pulseValue]);

  // Bounce animation effect
  useEffect(() => {
    if (type === 'bounce' && animating) {
      const bounceAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(bounceValue, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(bounceValue, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      bounceAnimation.start();
      return () => bounceAnimation.stop();
    } else if (type === 'bounce') {
      bounceValue.setValue(0);
    }
    return undefined;
  }, [animating, type, bounceValue, sizeConfig.spacing]);

  // Fade animation effect
  useEffect(() => {
    if (type === 'fade' && animating) {
      const fadeAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(fadeValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(fadeValue, {
            toValue: 0.3,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      fadeAnimation.start();
      return () => fadeAnimation.stop();
    } else if (type === 'fade') {
      fadeValue.setValue(0.3);
    }
    return undefined;
  }, [animating, type, fadeValue]);

  const renderSpinner = () => {
    const spin = spinValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });

    return (
      <AnimatedView
        style={[
          styles.spinner,
          {
            width: sizeConfig.containerSize,
            height: sizeConfig.containerSize,
            transform: [{ rotate: spin }],
          },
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
      </AnimatedView>
    );
  };

  const renderDots = () => {
    const dots = [0, 1, 2].map(index => {
      const scaleValue = dotsScaleValues[index];

      return (
        <AnimatedView
          key={index}
          style={[
            styles.dot,
            {
              width: sizeConfig.elementSize * 2,
              height: sizeConfig.elementSize * 2,
              borderRadius: sizeConfig.elementSize,
              marginHorizontal: sizeConfig.spacing / 2,
              transform: [{ scale: scaleValue || 1 }],
            },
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
        </AnimatedView>
      );
    });

    return <View style={styles.dotsContainer}>{dots}</View>;
  };

  const renderPulse = () => {
    return (
      <AnimatedView
        style={[
          styles.pulse,
          {
            width: sizeConfig.containerSize,
            height: sizeConfig.containerSize,
            borderRadius: sizeConfig.containerSize / 2,
            transform: [{ scale: pulseValue }],
          },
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
      </AnimatedView>
    );
  };

  const renderBounce = () => {
    const translateY = bounceValue.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -sizeConfig.spacing],
    });

    return (
      <AnimatedView
        style={[
          styles.bounce,
          {
            transform: [{ translateY }],
          },
        ]}
      >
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
      </AnimatedView>
    );
  };

  const renderFade = () => {
    return (
      <AnimatedView
        style={[
          styles.fade,
          {
            opacity: fadeValue,
          },
        ]}
      >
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
      </AnimatedView>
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
