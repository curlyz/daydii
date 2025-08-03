import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  interpolateColor,
  withSpring,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

interface GlassChartContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  chapterColor?: string;
  intensity?: number;
  pulseEffect?: boolean;
  onPress?: () => void;
}

const GlassChartContainer: React.FC<GlassChartContainerProps> = ({
  children,
  style,
  chapterColor = '#6366F1',
  intensity = 80,
  pulseEffect = true,
  onPress,
}) => {
  const pulseValue = useSharedValue(1);
  const shimmerValue = useSharedValue(0);
  const pressValue = useSharedValue(1);

  React.useEffect(() => {
    if (pulseEffect) {
      // Subtle breathing animation
      pulseValue.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 2000 }),
          withTiming(1, { duration: 2000 })
        ),
        -1,
        false
      );
    }

    // Shimmer effect
    shimmerValue.value = withRepeat(
      withTiming(1, { duration: 3000 }),
      -1,
      false
    );
    // ESLint: pulseValue and shimmerValue are stable shared values from useSharedValue
    // Adding them as dependencies would cause unnecessary re-runs of the effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseEffect]);

  const handlePressIn = () => {
    pressValue.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    pressValue.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseValue.value * pressValue.value }],
    };
  });

  const animatedShimmerStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      shimmerValue.value,
      [0, 0.5, 1],
      [
        `${chapterColor}15`, // 15% opacity at start
        `${chapterColor}25`, // 25% opacity at peak
        `${chapterColor}15`, // back to 15%
      ]
    );

    const borderColor = interpolateColor(
      shimmerValue.value,
      [0, 0.5, 1],
      [`${chapterColor}30`, `${chapterColor}50`, `${chapterColor}30`]
    );

    return {
      backgroundColor,
      borderColor,
    };
  });

  const ContainerComponent = onPress ? Pressable : Animated.View;
  const containerProps = onPress
    ? {
        onPressIn: handlePressIn,
        onPressOut: handlePressOut,
        onPress,
      }
    : {};

  return (
    <ContainerComponent
      {...containerProps}
      style={[styles.container, animatedContainerStyle, style]}
    >
      {/* Glass background with blur */}
      <BlurView intensity={intensity} style={styles.blurContainer}>
        <Animated.View style={[styles.glassBackground, animatedShimmerStyle]}>
          {/* Gradient overlay for depth */}
          <View
            style={[
              styles.gradientOverlay,
              { backgroundColor: `${chapterColor}08` },
            ]}
          />

          {/* Subtle border highlight */}
          <View
            style={[
              styles.borderHighlight,
              { borderColor: `${chapterColor}40` },
            ]}
          />

          {children}
        </Animated.View>
      </BlurView>
    </ContainerComponent>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginVertical: 10,
  },
  blurContainer: {
    borderRadius: 24,
    overflow: 'hidden',
    // iOS shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    // Android elevation
    elevation: 8,
  },
  glassBackground: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 24,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  borderHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    borderLeftColor: 'rgba(255, 255, 255, 0.1)',
    borderRightColor: 'rgba(255, 255, 255, 0.1)',
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
});

export default GlassChartContainer;
