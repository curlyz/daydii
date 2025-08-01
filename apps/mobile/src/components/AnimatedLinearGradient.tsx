import React, { useMemo } from 'react';
import { Animated, ViewStyle, ColorValue, StyleSheet } from 'react-native';
import { LinearGradient, LinearGradientPoint } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';

interface AnimatedLinearGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const AnimatedLinearGradient: React.FC<AnimatedLinearGradientProps> = ({
  gradient,
  style,
}) => {
  // Helper function to safely convert start/end to LinearGradientPoint | null
  const convertToGradientPoint = (
    point: { x: number; y: number } | undefined
  ): LinearGradientPoint | null => {
    return point ? ({ x: point.x, y: point.y } as LinearGradientPoint) : null;
  };

  // Helper function to safely convert string[] to required color array type
  const convertToColorArray = (
    colors: string[]
  ): readonly [ColorValue, ColorValue, ...ColorValue[]] => {
    if (colors.length < 2) {
      // Ensure at least 2 colors
      return [colors[0] || '#000000', colors[1] || '#000000'] as const;
    }
    // Use proper type conversion through unknown for complex type assertion
    return colors as unknown as readonly [
      ColorValue,
      ColorValue,
      ...ColorValue[],
    ];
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
    return (
      <LinearGradient
        colors={convertToColorArray(gradient.colors)}
        start={convertToGradientPoint(gradient.start)}
        end={convertToGradientPoint(gradient.end)}
        style={style}
      />
    );
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <Animated.View style={style}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={convertToColorArray(gradient.previousColors)}
        start={convertToGradientPoint(gradient.start)}
        end={convertToGradientPoint(gradient.end)}
        style={styles.absoluteFill}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[animatedStyle, styles.flex]}>
        <LinearGradient
          colors={convertToColorArray(gradient.colors)}
          start={convertToGradientPoint(gradient.start)}
          end={convertToGradientPoint(gradient.end)}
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
