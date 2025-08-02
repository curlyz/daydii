import React, { useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { ViewStyle, ColorValue, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, interpolate, withRepeat, withTiming, useSharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';
import { GlassCanvas } from './GlassCanvas';

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const LivingGradient: React.FC<LivingGradientProps> = ({ gradient, style }) => {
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
  const breathingAnim = useSharedValue(0);

  // Create subtle breathing animation
  useEffect(() => {
    if (!gradient.isLiving || !gradient.animationType) {
      breathingAnim.value = 0;
      return;
    }

    // Create gentle breathing effect for all animation types
    const duration = gradient.animationType === 'heartbeat' ? 2000 : 4000;
    breathingAnim.value = withRepeat(
      withTiming(1, { duration }),
      -1, // infinite repetitions
      true // reverse
    );
  }, [gradient.animationType, gradient.isLiving, breathingAnim]);

  // Color transition animation for smooth changes
  const colorAnimatedStyle = useAnimatedStyle(() => {
    if (!gradient.animationProgress) {
      return { opacity: 1 };
    }

    return {
      opacity: interpolate(gradient.animationProgress.value, [0, 1], [0, 1]),
    };
  }, [gradient.animationProgress]);

  // Subtle breathing effect style - very gentle opacity change
  const breathingStyle = useAnimatedStyle(() => {
    if (!gradient.isLiving) return { opacity: 1 };

    return {
      opacity: interpolate(breathingAnim.value, [0, 1], [0.95, 1]), // Very subtle 5% opacity variation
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
