import React, { useEffect, useRef, useMemo } from 'react';
import { Animated, ViewStyle, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const LivingGradient: React.FC<LivingGradientProps> = ({ gradient, style }) => {
  // Animation values for organic movement
  const orientationAnim = useRef(new Animated.Value(0)).current;
  const offsetXAnim = useRef(new Animated.Value(0)).current;
  const offsetYAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Create looping animations based on type
  useEffect(() => {
    if (!gradient.isLiving || !gradient.animationType) return;

    const createAnimation = () => {
      switch (gradient.animationType) {
        case 'heartbeat':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(scaleAnim, {
                toValue: 1.05,
                duration: 800,
                useNativeDriver: true,
              }),
              Animated.timing(scaleAnim, {
                toValue: 0.98,
                duration: 400,
                useNativeDriver: true,
              }),
              Animated.timing(scaleAnim, {
                toValue: 1.02,
                duration: 600,
                useNativeDriver: true,
              }),
              Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 1200,
                useNativeDriver: true,
              }),
            ])
          );

        case 'breathing':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(scaleAnim, {
                toValue: 1.08,
                duration: 3000,
                useNativeDriver: true,
              }),
              Animated.timing(scaleAnim, {
                toValue: 0.95,
                duration: 2500,
                useNativeDriver: true,
              }),
            ])
          );

        case 'wave':
          return Animated.loop(
            Animated.parallel([
              Animated.sequence([
                Animated.timing(offsetXAnim, {
                  toValue: 0.1,
                  duration: 2500,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetXAnim, {
                  toValue: -0.08,
                  duration: 2000,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetXAnim, {
                  toValue: 0,
                  duration: 1500,
                  useNativeDriver: true,
                }),
              ]),
              Animated.sequence([
                Animated.timing(offsetYAnim, {
                  toValue: -0.05,
                  duration: 1800,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetYAnim, {
                  toValue: 0.08,
                  duration: 2200,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetYAnim, {
                  toValue: 0,
                  duration: 2000,
                  useNativeDriver: true,
                }),
              ]),
            ])
          );

        case 'wind':
          return Animated.loop(
            Animated.parallel([
              Animated.sequence([
                Animated.timing(orientationAnim, {
                  toValue: 0.15,
                  duration: 4000,
                  useNativeDriver: true,
                }),
                Animated.timing(orientationAnim, {
                  toValue: -0.1,
                  duration: 3500,
                  useNativeDriver: true,
                }),
                Animated.timing(orientationAnim, {
                  toValue: 0,
                  duration: 2500,
                  useNativeDriver: true,
                }),
              ]),
              Animated.sequence([
                Animated.timing(offsetXAnim, {
                  toValue: 0.12,
                  duration: 3000,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetXAnim, {
                  toValue: -0.08,
                  duration: 3500,
                  useNativeDriver: true,
                }),
                Animated.timing(offsetXAnim, {
                  toValue: 0,
                  duration: 3000,
                  useNativeDriver: true,
                }),
              ]),
            ])
          );

        default:
          return null;
      }
    };

    const animation = createAnimation();
    if (animation) {
      animation.start();
    }

    return () => {
      if (animation) {
        animation.stop();
      }
    };
  }, [
    gradient.animationType,
    gradient.isLiving,
    scaleAnim,
    offsetXAnim,
    offsetYAnim,
    orientationAnim,
  ]);

  // Calculate dynamic gradient positions based on animations
  const animatedStart = useMemo(() => {
    if (!gradient.isLiving || !gradient.start) return gradient.start;

    return {
      x: Math.max(0, Math.min(1, (gradient.start.x || 0) + offsetXAnim._value)),
      y: Math.max(0, Math.min(1, (gradient.start.y || 0) + offsetYAnim._value)),
    };
  }, [
    gradient.start,
    gradient.isLiving,
    offsetXAnim._value,
    offsetYAnim._value,
  ]);

  const animatedEnd = useMemo(() => {
    if (!gradient.isLiving || !gradient.end) return gradient.end;

    return {
      x: Math.max(
        0,
        Math.min(1, (gradient.end.x || 1) + offsetXAnim._value * 0.7)
      ),
      y: Math.max(
        0,
        Math.min(1, (gradient.end.y || 1) + offsetYAnim._value * 0.7)
      ),
    };
  }, [gradient.end, gradient.isLiving, offsetXAnim._value, offsetYAnim._value]);

  // Animated container style
  const containerStyle = useMemo(() => {
    const baseStyle: ViewStyle = {
      ...style,
    };

    if (!gradient.isLiving) return baseStyle;

    return [
      baseStyle,
      {
        transform: [
          { scale: scaleAnim },
          {
            rotate: orientationAnim.interpolate({
              inputRange: [-1, 1],
              outputRange: ['-15deg', '15deg'],
            }) as any,
          },
        ],
      },
    ];
  }, [style, gradient.isLiving, scaleAnim, orientationAnim]);

  // Color transition animation for smooth changes
  const colorAnimatedStyle = useMemo(() => {
    if (!gradient.animationProgress) {
      return { opacity: 1 };
    }

    return {
      opacity: gradient.animationProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      }),
    };
  }, [gradient.animationProgress]);

  // If no animation in progress, render single living gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <Animated.View style={containerStyle}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={animatedStart}
          end={animatedEnd}
          style={{ flex: 1 }}
        />
      </Animated.View>
    );
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <Animated.View style={containerStyle}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={
          gradient.previousColors as readonly [
            ColorValue,
            ColorValue,
            ...ColorValue[],
          ]
        }
        start={animatedStart}
        end={animatedEnd}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        }}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[colorAnimatedStyle, { flex: 1 }]}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={animatedStart}
          end={animatedEnd}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default LivingGradient;
