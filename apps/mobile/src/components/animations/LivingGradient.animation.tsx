import React, { useEffect, memo } from 'react';
import { ViewStyle, ColorValue, StyleSheet, AppState } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  withRepeat,
  withTiming,
  useSharedValue,
  SharedValue,
  AnimatedStyle,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../../contexts/Background.context';
// GlassCanvas removed - Skia dependency eliminated

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  scrollVelocity?: number;
}

// Hook for breathing animation logic with app state awareness
const useBreathingAnimation = (
  gradient: AnimatedBackgroundGradient
): {
  breathingAnim: SharedValue<number>;
  breathingStyle: AnimatedStyle<ViewStyle>;
} => {
  const breathingAnim = useSharedValue(0);

  useEffect(() => {
    if (!gradient.isLiving || !gradient.animationType) {
      cancelAnimation(breathingAnim);
      breathingAnim.value = withTiming(0, { duration: 300 });
      return () => {
        // No cleanup needed when gradient is not living
      };
    }

    // Only animate when app is active
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        const duration = gradient.animationType === 'heartbeat' ? 2000 : 4000;
        breathingAnim.value = withRepeat(withTiming(1, { duration }), -1, true);
      } else {
        cancelAnimation(breathingAnim);
        breathingAnim.value = withTiming(0, { duration: 300 });
      }
    };

    // Start animation if app is already active
    if (AppState.currentState === 'active') {
      const duration = gradient.animationType === 'heartbeat' ? 2000 : 4000;
      breathingAnim.value = withRepeat(withTiming(1, { duration }), -1, true);
    }

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );

    return () => {
      subscription.remove();
      cancelAnimation(breathingAnim);
    };
  }, [gradient.animationType, gradient.isLiving, breathingAnim]);

  const breathingStyle = useAnimatedStyle(() => {
    if (!gradient.isLiving) {
      return { opacity: 1 };
    }
    return {
      opacity: interpolate(breathingAnim.value, [0, 1], [0.95, 1]),
    };
  }, [gradient.isLiving]);

  return { breathingAnim, breathingStyle };
};

// Single gradient component - memoized to prevent re-renders
const SingleLivingGradient = memo<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  gradientStart: { x: number; y: number };
  gradientEnd: { x: number; y: number };
  breathingStyle: AnimatedStyle<ViewStyle>;
}>(({ gradient, style, gradientStart, gradientEnd, breathingStyle }) => (
  <Animated.View style={[style, breathingStyle]}>
    <LinearGradient
      colors={
        gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]
      }
      start={gradientStart}
      end={gradientEnd}
      style={styles.flex1}
    />
  </Animated.View>
));

SingleLivingGradient.displayName = 'SingleLivingGradient';

// Animated gradient transition component - memoized
const AnimatedLivingGradient = memo<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  gradientStart: { x: number; y: number };
  gradientEnd: { x: number; y: number };
  breathingStyle: AnimatedStyle<ViewStyle>;
  colorAnimatedStyle: AnimatedStyle<ViewStyle>;
}>(
  ({
    gradient,
    style,
    gradientStart,
    gradientEnd,
    breathingStyle,
    colorAnimatedStyle,
  }) => (
    <Animated.View style={[style, breathingStyle]}>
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
    </Animated.View>
  )
);

AnimatedLivingGradient.displayName = 'AnimatedLivingGradient';

const LivingGradient: React.FC<LivingGradientProps> = ({
  gradient,
  style,
  scrollVelocity: _scrollVelocity,
}) => {
  // Simple gradient points - no useMemo for basic object properties
  const gradientStart = gradient.start || { x: 0, y: 0 };
  const gradientEnd = gradient.end || { x: 0, y: 1 };

  const { breathingStyle } = useBreathingAnimation(gradient);

  const colorAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    if (!gradient.animationProgress) {
      return { opacity: 1 };
    }
    return {
      opacity: interpolate(gradient.animationProgress.value, [0, 1], [0, 1]),
    };
  });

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
