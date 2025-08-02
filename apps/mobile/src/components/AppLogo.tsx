import React, { useEffect, useRef } from 'react';
import { View, ViewStyle, Animated } from 'react-native';
import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import { useBackground } from '../contexts/BackgroundContext';

interface AppLogoProps {
  size?: number;
  style?: ViewStyle;
  variant?: 'default' | 'monochrome' | 'glass';
  animated?: boolean;
}

const AppLogo: React.FC<AppLogoProps> = ({
  size = 48,
  style,
  variant = 'glass',
  animated = true,
}) => {
  const { currentGradient } = useBackground();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;

    const breathingAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    const rotationAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 20000,
        useNativeDriver: true,
      })
    );

    breathingAnimation.start();
    rotationAnimation.start();

    return () => {
      breathingAnimation.stop();
      rotationAnimation.stop();
    };
  }, [animated, scaleAnim, rotateAnim]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getColors = () => {
    switch (variant) {
      case 'monochrome':
        return {
          sunGradient: ['#FFFFFF', '#E5E5E5'],
          raysColor: '#FFFFFF',
          horizonColor: '#CCCCCC',
        };
      case 'glass':
        return {
          sunGradient: currentGradient.colors,
          raysColor: 'rgba(255, 255, 255, 0.9)',
          horizonColor: 'rgba(255, 255, 255, 0.6)',
        };
      default:
        return {
          sunGradient: ['#FFC947', '#FF8A00'],
          raysColor: '#FFD700',
          horizonColor: '#FF6B6B',
        };
    }
  };

  const colors = getColors();

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Animated.View
        style={{
          transform: [{ scale: scaleAnim }, { rotate: rotation }],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="sunGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={colors.sunGradient[0]} />
              <Stop offset="100%" stopColor={colors.sunGradient[1]} />
            </LinearGradient>
          </Defs>

          {/* Sun rays - animated rotation */}
          <Path
            d="M50 15 L50 8"
            stroke={colors.raysColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <Path
            d="M35 20 L30 15"
            stroke={colors.raysColor}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <Path
            d="M65 20 L70 15"
            stroke={colors.raysColor}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <Path
            d="M25 35 L18 30"
            stroke={colors.raysColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
          <Path
            d="M75 35 L82 30"
            stroke={colors.raysColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
          <Path
            d="M20 50 L13 50"
            stroke={colors.raysColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.5"
          />
          <Path
            d="M80 50 L87 50"
            stroke={colors.raysColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.5"
          />

          {/* Horizon line */}
          <Path
            d="M10 65 Q50 55 90 65"
            stroke={colors.horizonColor}
            strokeWidth="2"
            fill="none"
            opacity="0.6"
          />

          {/* Sun circle with gradient */}
          <Circle
            cx="50"
            cy="50"
            r="20"
            fill="url(#sunGradient)"
            stroke="rgba(255, 255, 255, 0.4)"
            strokeWidth="1"
          />

          {/* Inner sun glow */}
          <Circle cx="50" cy="50" r="14" fill="rgba(255, 255, 255, 0.3)" />

          {/* Central bright spot */}
          <Circle cx="50" cy="50" r="8" fill="rgba(255, 255, 255, 0.8)" />
        </Svg>
      </Animated.View>
    </View>
  );
};

export default AppLogo;
