import React, { useMemo, useEffect } from 'react';
import { Animated, ViewStyle, ColorValue, StyleSheet } from 'react-native';
import { LinearGradient, LinearGradientPoint } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';
import { usePerformanceMonitor } from '../utils/performanceMonitor';

interface AnimatedLinearGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const AnimatedLinearGradient: React.FC<AnimatedLinearGradientProps> = ({
  gradient,
  style,
}) => {
  const { trackMount, trackRender } = usePerformanceMonitor(
    'AnimatedLinearGradient'
  );

  useEffect(() => {
    const cleanup = trackMount();
    return cleanup;
  }, [trackMount]);

  useEffect(() => {
    const cleanup = trackRender();
    return cleanup;
  });
  // Helper function to safely convert start/end to LinearGradientPoint | null
  const convertToGradientPoint = (
    point: { x: number; y: number } | undefined
  ): LinearGradientPoint | null => {
    return point ? ({ x: point.x, y: point.y } as LinearGradientPoint) : null;
  };

  // Helper function to safely convert color array to required type
  const convertToColorArray = (
    colors: readonly [ColorValue, ColorValue, ...ColorValue[]] | undefined
  ): readonly [ColorValue, ColorValue, ...ColorValue[]] => {
    if (!colors || colors.length < 2) {
      // Ensure at least 2 colors
      return [colors?.[0] || '#000000', colors?.[1] || '#000000'] as const;
    }
    // Colors are already the correct type, just return them
    return colors;
  };

  // Create animated style that transitions opacity between two gradient layers
  const animatedStyle = useMemo(() => {
    if (!gradient.animationProgress) {
      return styles.defaultOpacity;
    }

    return {
      opacity: gradient.animationProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      }),
    };
  }, [gradient.animationProgress]);

  // If no animation in progress, render single gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    const gradientProps: {
      colors: readonly [ColorValue, ColorValue, ...ColorValue[]];
      style?: ViewStyle;
      start?: LinearGradientPoint;
      end?: LinearGradientPoint;
    } = {
      colors: convertToColorArray(gradient.colors),
      style,
    };
    const startPoint = convertToGradientPoint(gradient.start);
    const endPoint = convertToGradientPoint(gradient.end);
    if (startPoint) gradientProps.start = startPoint;
    if (endPoint) gradientProps.end = endPoint;

    return <LinearGradient {...gradientProps} />;
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <Animated.View style={style}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={convertToColorArray(gradient.previousColors)}
        {...(convertToGradientPoint(gradient.start) && {
          start: convertToGradientPoint(gradient.start)!,
        })}
        {...(convertToGradientPoint(gradient.end) && {
          end: convertToGradientPoint(gradient.end)!,
        })}
        style={styles.absoluteFill}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[animatedStyle, styles.flex]}>
        <LinearGradient
          colors={convertToColorArray(gradient.colors)}
          {...(convertToGradientPoint(gradient.start) && {
            start: convertToGradientPoint(gradient.start)!,
          })}
          {...(convertToGradientPoint(gradient.end) && {
            end: convertToGradientPoint(gradient.end)!,
          })}
          style={styles.flex}
        />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  absoluteFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  flex: {
    flex: 1,
  },
  defaultOpacity: {
    opacity: 1,
  },
});

export default AnimatedLinearGradient;
