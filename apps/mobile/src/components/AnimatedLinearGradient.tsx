import React from 'react';
import { Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';

interface AnimatedLinearGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: any;
}

// Helper function to interpolate between hex colors
const interpolateColor = (
  animationValue: Animated.Value,
  fromColor: string,
  toColor: string
): Animated.AnimatedInterpolation<string> => {
  return animationValue.interpolate({
    inputRange: [0, 1],
    outputRange: [fromColor, toColor],
  });
};

// Helper function to ensure we have matching color arrays
const normalizeColorArrays = (
  previousColors: string[] = [],
  newColors: string[]
): [string[], string[]] => {
  const maxLength = Math.max(previousColors.length, newColors.length);
  
  // Pad shorter array by repeating last color
  const normalizedPrevious = [...previousColors];
  const normalizedNew = [...newColors];
  
  while (normalizedPrevious.length < maxLength) {
    normalizedPrevious.push(normalizedPrevious[normalizedPrevious.length - 1] || '#000000');
  }
  
  while (normalizedNew.length < maxLength) {
    normalizedNew.push(normalizedNew[normalizedNew.length - 1] || '#000000');
  }
  
  return [normalizedPrevious, normalizedNew];
};

const AnimatedLinearGradient: React.FC<AnimatedLinearGradientProps> = ({
  gradient,
  style,
}) => {
  // If no animation in progress, render static gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <LinearGradient
        colors={gradient.colors}
        start={gradient.start}
        end={gradient.end}
        style={style}
      />
    );
  }

  // Animate between previous and current colors
  const [normalizedPrevious, normalizedNew] = normalizeColorArrays(
    gradient.previousColors,
    gradient.colors
  );

  // Create interpolated colors
  const animatedColors = normalizedPrevious.map((prevColor, index) =>
    interpolateColor(
      gradient.animationProgress!,
      prevColor,
      normalizedNew[index]
    )
  );

  return (
    <Animated.View style={style}>
      <LinearGradient
        colors={animatedColors as any} // Animated colors
        start={gradient.start}
        end={gradient.end}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
};

export default AnimatedLinearGradient;