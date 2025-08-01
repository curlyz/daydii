import React, { useMemo } from 'react';
import { Animated, ViewStyle, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';

interface AnimatedLinearGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const AnimatedLinearGradient: React.FC<AnimatedLinearGradientProps> = ({
  gradient,
  style,
}) => {
  // Create animated style that transitions opacity between two gradient layers
  const animatedStyle = useMemo(() => {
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

  // If no animation in progress, render single gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <LinearGradient
        colors={
          gradient.colors as readonly [ColorValue, ColorValue, ...ColorValue[]]
        }
        start={gradient.start}
        end={gradient.end}
        style={style}
      />
    );
  }

  // Render two gradients with animated opacity for smooth transition
  return (
    <Animated.View style={style}>
      {/* Previous gradient (background layer) */}
      <LinearGradient
        colors={
          gradient.previousColors as readonly [
            ColorValue,
            ColorValue,
            ...ColorValue[],
          ]
        }
        start={gradient.start}
        end={gradient.end}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        }}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[animatedStyle, { flex: 1 }]}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={gradient.start}
          end={gradient.end}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default AnimatedLinearGradient;
