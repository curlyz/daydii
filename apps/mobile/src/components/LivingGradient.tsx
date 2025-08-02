import React, { useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { Animated, ViewStyle, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const LivingGradient: React.FC<LivingGradientProps> = memo(({ gradient, style }) => {
  const animationEndRef = useRef<(() => void) | null>(null);
  // Animation values for organic movement - using native driver where possible
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const transformAnim = useRef(new Animated.Value(0)).current;
  
  // Memoized gradient points to avoid recalculation
  const gradientStart = useMemo(() => gradient.start || { x: 0, y: 0 }, [gradient.start]);
  const gradientEnd = useMemo(() => gradient.end || { x: 0, y: 1 }, [gradient.end]);

  // Create optimized animations with native driver
  const createLivingAnimation = useCallback(() => {
    if (!gradient.isLiving || !gradient.animationType) return null;

    // Track animation performance
    animationEndRef.current = performanceMonitor.trackAnimation(
      `LivingGradient-${gradient.animationType}`
    );

    switch (gradient.animationType) {
      case 'heartbeat':
        return Animated.loop(
          Animated.sequence([
            Animated.timing(transformAnim, {
              toValue: 1.03,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(transformAnim, {
              toValue: 0.98,
              duration: 400,
              useNativeDriver: true,
            }),
            Animated.timing(transformAnim, {
              toValue: 1.01,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(transformAnim, {
              toValue: 1,
              duration: 1200,
              useNativeDriver: true,
            }),
          ])
        );

      case 'breathing':
      case 'wave':
      case 'wind':
        return Animated.loop(
          Animated.sequence([
            Animated.timing(opacityAnim, {
              toValue: 0.85,
              duration: 3000,
              useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
              toValue: 1,
              duration: 2500,
              useNativeDriver: true,
            }),
          ])
        );

      default:
        return null;
    }
  }, [gradient.animationType, gradient.isLiving, transformAnim, opacityAnim]);

  useEffect(() => {
    const animation = createLivingAnimation();
    if (animation) {
      animation.start();
    }

    return () => {
      if (animation) {
        animation.stop();
      }
      if (animationEndRef.current) {
        animationEndRef.current();
        animationEndRef.current = null;
      }
    };
  }, [createLivingAnimation]);

  // Memoized transform style using native driver
  const transformStyle = useMemo(() => {
    if (!gradient.isLiving) return {};
    
    return {
      transform: [
        {
          scale: transformAnim.interpolate({
            inputRange: [0.98, 1, 1.03],
            outputRange: [0.98, 1, 1.03],
            extrapolate: 'clamp',
          }),
        },
      ],
      opacity: opacityAnim,
    };
  }, [gradient.isLiving, transformAnim, opacityAnim]);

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
      <Animated.View style={[style, transformStyle]}>
        <LinearGradient
          colors={gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]}
          start={gradientStart}
          end={gradientEnd}
          style={{ flex: 1 }}
        />
      </Animated.View>
    );
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <Animated.View style={[style, transformStyle]}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={gradient.previousColors as readonly [ColorValue, ColorValue, ...ColorValue[]]}
        start={gradientStart}
        end={gradientEnd}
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
          colors={gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]}
          start={gradientStart}
          end={gradientEnd}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default LivingGradient;
