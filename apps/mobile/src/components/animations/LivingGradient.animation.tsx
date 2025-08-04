import React, { useEffect, useMemo, memo } from 'react';
import { ViewStyle, ColorValue, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  withRepeat,
  withTiming,
  useSharedValue,
  SharedValue,
  AnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../../contexts/Background.context';
// GlassCanvas removed - Skia dependency eliminated

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  scrollVelocity?: number;
}

// Hook for breathing animation logic
const useBreathingAnimation = (
  gradient: AnimatedBackgroundGradient
): {
  breathingAnim: SharedValue<number>;
  breathingStyle: AnimatedStyle<ViewStyle>;
} => {
  const breathingAnim = useSharedValue(0);

  // Create subtle breathing animation
  useEffect(() => {
    if (!gradient.isLiving || !gradient.animationType) {
      breathingAnim.value = withTiming(0, { duration: 300 });
      return () => {}; // Return empty cleanup function
    }

    // Create gentle breathing effect for all animation types
    const duration = gradient.animationType === 'heartbeat' ? 2000 : 4000;
    breathingAnim.value = withRepeat(
      withTiming(1, { duration }),
      -1, // infinite repetitions
      true // reverse
    );

    // Cleanup function to stop infinite animation
    return () => {
      breathingAnim.value = withTiming(0, { duration: 300 });
    };
  }, [gradient.animationType, gradient.isLiving, breathingAnim]);

  // Subtle breathing effect style - very gentle opacity change
  const breathingStyle = useAnimatedStyle(() => {
    if (!gradient.isLiving) {
      return { opacity: 1 };
    }

    return {
      opacity: interpolate(breathingAnim.value, [0, 1], [0.95, 1]), // Very subtle 5% opacity variation
    };
  }, [gradient.isLiving, breathingAnim]);

  return { breathingAnim, breathingStyle };
};

// Single gradient component
const SingleLivingGradient: React.FC<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  gradientStart: { x: number; y: number };
  gradientEnd: { x: number; y: number };
  breathingStyle: AnimatedStyle<ViewStyle>;
}> = ({ gradient, style, gradientStart, gradientEnd, breathingStyle }) => (
  <Animated.View style={[style, breathingStyle]}>
    <LinearGradient
      colors={
        gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]
      }
      start={gradientStart}
      end={gradientEnd}
      style={styles.flex1}
    />
    {/* Floating orbs removed with Skia dependency */}
  </Animated.View>
);

// Animated gradient transition component
const AnimatedLivingGradient: React.FC<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  gradientStart: { x: number; y: number };
  gradientEnd: { x: number; y: number };
  breathingStyle: AnimatedStyle<ViewStyle>;
  colorAnimatedStyle: AnimatedStyle<ViewStyle>;
}> = ({
  gradient,
  style,
  gradientStart,
  gradientEnd,
  breathingStyle,
  colorAnimatedStyle,
}) => (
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
          gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]
        }
        start={gradientStart}
        end={gradientEnd}
        style={styles.flex1}
      />
    </Animated.View>
    {/* Floating orbs removed with Skia dependency */}
  </Animated.View>
);

const LivingGradient: React.FC<LivingGradientProps> = ({
  gradient,
  style,
  scrollVelocity: _scrollVelocity,
}) => {
  // Memoized gradient points to avoid recalculation - NEVER change these to avoid white spaces
  const gradientStart = useMemo(
    () => gradient.start || { x: 0, y: 0 },
    [gradient.start]
  );
  const gradientEnd = useMemo(
    () => gradient.end || { x: 0, y: 1 },
    [gradient.end]
  );

  const { breathingStyle } = useBreathingAnimation(gradient);

  // Color transition animation for smooth changes
  const colorAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    if (!gradient.animationProgress) {
      return { opacity: 1 };
    }

    return {
      opacity: interpolate(gradient.animationProgress.value, [0, 1], [0, 1]),
    };
  }, [gradient.animationProgress]);

  // If no animation in progress, render single gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <SingleLivingGradient
        gradient={gradient}
        style={style}
        gradientStart={gradientStart}
        gradientEnd={gradientEnd}
        breathingStyle={breathingStyle}
      />
    );
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <AnimatedLivingGradient
      gradient={gradient}
      style={style}
      gradientStart={gradientStart}
      gradientEnd={gradientEnd}
      breathingStyle={breathingStyle}
      colorAnimatedStyle={colorAnimatedStyle}
    />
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
  // orbsCanvas removed with Skia dependency
});

export default memo(LivingGradient);
