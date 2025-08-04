import React, { useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useBackground } from '../../contexts/Background.context';

interface MorningLogoProps {
  size?: number;
  style?: ViewStyle;
  animated?: boolean;
}

// Style helper functions
const getOuterGlowStyle = (size: number) => ({
  position: 'absolute' as const,
  width: size,
  height: size,
  borderRadius: size / 2,
  backgroundColor: 'rgba(255, 255, 255, 0.1)',
  shadowColor: '#FFFFFF',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.3,
  shadowRadius: size * 0.15,
});

const getMainCircleStyle = (size: number) => ({
  width: size * 0.85,
  height: size * 0.85,
  borderRadius: (size * 0.85) / 2,
  position: 'absolute' as const,
  top: size * 0.075,
  left: size * 0.075,
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.3,
  shadowRadius: 4,
});

const getInnerHighlightStyle = (size: number) => ({
  position: 'absolute' as const,
  width: size * 0.6,
  height: size * 0.6,
  borderRadius: (size * 0.6) / 2,
  top: size * 0.2,
  left: size * 0.2,
  backgroundColor: 'rgba(255, 255, 255, 0.15)',
  shadowColor: '#FFFFFF',
  shadowOffset: { width: 0, height: -1 },
  shadowOpacity: 0.4,
  shadowRadius: 2,
});

const getCentralSpotStyle = (size: number) => ({
  position: 'absolute' as const,
  width: size * 0.25,
  height: size * 0.25,
  borderRadius: (size * 0.25) / 2,
  top: size * 0.3,
  left: size * 0.3,
  backgroundColor: 'rgba(255, 255, 255, 0.8)',
  shadowColor: '#FFFFFF',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: size * 0.08,
});

const MorningLogo: React.FC<MorningLogoProps> = ({
  size = 60,
  style,
  animated = true,
}) => {
  const { currentGradient } = useBackground();

  // Animation values for organic breathing effect
  const scaleAnim = useSharedValue(1);
  const rotateAnim = useSharedValue(0);
  const opacityAnim = useSharedValue(0.8);

  useEffect(() => {
    if (!animated) {
      return;
    }

    // Create organic breathing animation
    scaleAnim.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 3000 }),
        withTiming(0.95, { duration: 2000 }),
        withTiming(1, { duration: 2500 })
      ),
      -1, // infinite repeat
      false
    );

    opacityAnim.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000 }),
        withTiming(0.7, { duration: 2000 }),
        withTiming(0.8, { duration: 2500 })
      ),
      -1, // infinite repeat
      false
    );

    // Gentle rotation animation
    rotateAnim.value = withRepeat(
      withTiming(1, { duration: 30000 }), // 30 second slow rotation
      -1, // infinite repeat
      false
    );
  }, [animated, scaleAnim, rotateAnim, opacityAnim]);

  const animatedStyle = useAnimatedStyle(() => {
    const rotation = interpolate(
      rotateAnim.value,
      [0, 1],
      [0, 360],
      Extrapolate.CLAMP
    );

    return {
      transform: [
        { scale: scaleAnim.value },
        { rotate: `${rotation}deg` },
      ] as const,
      opacity: opacityAnim.value,
    };
  });

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Animated.View
        style={[
          {
            width: size,
            height: size,
          },
          animatedStyle,
        ]}
      >
        {/* Outer glow ring */}
        <View style={getOuterGlowStyle(size)} />

        {/* Main gradient circle */}
        <LinearGradient
          colors={
            currentGradient.colors as readonly [string, string, ...string[]]
          }
          start={currentGradient.start || { x: 0, y: 0 }}
          end={currentGradient.end || { x: 1, y: 1 }}
          style={getMainCircleStyle(size)}
        />

        {/* Inner highlight for depth */}
        <View style={getInnerHighlightStyle(size)} />

        {/* Central bright spot */}
        <View style={getCentralSpotStyle(size)} />
      </Animated.View>
    </View>
  );
};

export default MorningLogo;
