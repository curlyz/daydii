import React, { useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { Animated, ViewStyle, ColorValue, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';
import { GlassCanvas } from './GlassCanvas';

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const LivingGradient: React.FC<LivingGradientProps> = ({ gradient, style }) => {
  const animationEndRef = useRef<(() => void) | null>(null);

  // Memoized gradient points to avoid recalculation - NEVER change these to avoid white spaces
  const gradientStart = useMemo(
    () => gradient.start || { x: 0, y: 0 },
    [gradient.start]
  );
  const gradientEnd = useMemo(
    () => gradient.end || { x: 0, y: 1 },
    [gradient.end]
  );

  // Subtle color breathing animation - NO container transforms
  const breathingAnim = useRef(new Animated.Value(0)).current;

  // Create subtle breathing animation
  const createLivingAnimation = useCallback(() => {
    if (!gradient.isLiving || !gradient.animationType) return null;

    // Track animation performance
    animationEndRef.current = performanceMonitor.trackAnimation(
      `LivingGradient-${gradient.animationType}`
    );

    // Create gentle breathing effect for all animation types
    return Animated.loop(
      Animated.sequence([
        Animated.timing(breathingAnim, {
          toValue: 1,
          duration: gradient.animationType === 'heartbeat' ? 2000 : 4000,
          useNativeDriver: true, // Opacity can use native driver
        }),
        Animated.timing(breathingAnim, {
          toValue: 0,
          duration: gradient.animationType === 'heartbeat' ? 2000 : 4000,
          useNativeDriver: true,
        }),
      ])
    );
  }, [gradient.animationType, gradient.isLiving]); // Remove breathingAnim from dependencies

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

  // Subtle breathing effect style - very gentle opacity change
  const breathingStyle = useMemo(() => {
    if (!gradient.isLiving) return { opacity: 1 };

    return {
      opacity: breathingAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.95, 1], // Very subtle 5% opacity variation
      }),
    };
  }, [gradient.isLiving, breathingAnim]);

  // If no animation in progress, render single gradient with floating orbs - ALWAYS fills container
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <Animated.View style={[style, breathingStyle]}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={gradientStart}
          end={gradientEnd}
          style={styles.flex1}
        />
        {/* Floating orbs synchronized with breathing animation */}
        {gradient.isLiving && (
          <GlassCanvas
            style={styles.orbsCanvas}
            particleCount={4}
            animationType="breathing"
            enabled={true}
          />
        )}
      </Animated.View>
    );
  }

  // Render two gradients with animated opacity for smooth transition with floating orbs - ALWAYS fills container
  return (
    <Animated.View style={[style, breathingStyle]}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={
          gradient.previousColors as readonly [
            ColorValue,
            ColorValue,
            ...ColorValue[],
          ]
        }
        start={gradientStart}
        end={gradientEnd}
        style={styles.absoluteFill}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[colorAnimatedStyle, styles.flex1]}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={gradientStart}
          end={gradientEnd}
          style={styles.flex1}
        />
      </Animated.View>
      {/* Floating orbs synchronized with breathing animation */}
      {gradient.isLiving && (
        <GlassCanvas
          style={styles.orbsCanvas}
          particleCount={4}
          animationType="breathing"
          enabled={true}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  absoluteFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  orbsCanvas: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 1, // Above gradients but below content
  },
});

export default memo(LivingGradient);
