import React, { memo } from 'react';
import { ViewStyle, ColorValue, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  AnimatedStyle,
} from 'react-native-reanimated';

import { LinearGradient, LinearGradientPoint } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../../contexts/Background.context';

interface AnimatedLinearGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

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

// Create single gradient component
const SingleGradientComponent: React.FC<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}> = ({ gradient, style }) => {
  const gradientProps: {
    colors: readonly [ColorValue, ColorValue, ...ColorValue[]];
    style?: ViewStyle;
    start?: LinearGradientPoint;
    end?: LinearGradientPoint;
  } = {
    colors: convertToColorArray(gradient.colors),
    ...(style && { style }),
  };

  const startPoint = convertToGradientPoint(gradient.start);
  const endPoint = convertToGradientPoint(gradient.end);

  if (startPoint) {
    gradientProps.start = startPoint;
  }
  if (endPoint) {
    gradientProps.end = endPoint;
  }

  return <LinearGradient {...gradientProps} />;
};

// Create animated gradient transition component
const AnimatedGradientTransition: React.FC<{
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
  animatedStyle: AnimatedStyle<ViewStyle>;
}> = ({ gradient, style, animatedStyle }) => (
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

const AnimatedLinearGradient: React.FC<AnimatedLinearGradientProps> = ({
  gradient,
  style,
}) => {
  // Use the shared value directly from the context
  const progress = gradient.animationProgress;

  // Create animated style that transitions opacity between two gradient layers
  const animatedStyle = useAnimatedStyle(() => {
    if (!progress) {
      return { opacity: 1 };
    }
    return {
      opacity: interpolate(progress.value, [0, 1], [0, 1]),
    };
  }, [progress]);

  // If no animation in progress, render single gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return <SingleGradientComponent gradient={gradient} style={style} />;
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <AnimatedGradientTransition
      gradient={gradient}
      style={style}
      animatedStyle={animatedStyle}
    />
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
});

export default memo(AnimatedLinearGradient);
