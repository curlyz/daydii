import React, { useEffect, useRef } from 'react';
import { View, Animated, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useBackground } from '../contexts/BackgroundContext';

interface RiseLogoProps {
  size?: number;
  style?: ViewStyle;
  animated?: boolean;
}

const RiseLogo: React.FC<RiseLogoProps> = ({
  size = 60,
  style,
  animated = true,
}) => {
  const { currentGradient } = useBackground();

  // Animation values for organic breathing effect
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (!animated) return;

    // Create organic breathing animation
    const breathingAnimation = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.08,
            duration: 3000,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 3000,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 0.95,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.7,
            duration: 2000,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 2500,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.8,
            duration: 2500,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    // Gentle rotation animation
    const rotationAnimation = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 30000, // 30 second slow rotation
        useNativeDriver: true,
      })
    );

    breathingAnimation.start();
    rotationAnimation.start();

    return () => {
      breathingAnimation.stop();
      rotationAnimation.stop();
    };
  }, [animated, scaleAnim, rotateAnim, opacityAnim]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{ scale: scaleAnim }, { rotate: rotation }],
          opacity: opacityAnim,
        }}
      >
        {/* Outer glow ring */}
        <View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            shadowColor: '#FFFFFF',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.3,
            shadowRadius: size * 0.15,
          }}
        />

        {/* Main gradient circle */}
        <LinearGradient
          colors={
            currentGradient.colors as readonly [string, string, ...string[]]
          }
          start={currentGradient.start || { x: 0, y: 0 }}
          end={currentGradient.end || { x: 1, y: 1 }}
          style={{
            width: size * 0.85,
            height: size * 0.85,
            borderRadius: (size * 0.85) / 2,
            position: 'absolute',
            top: size * 0.075,
            left: size * 0.075,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 4,
          }}
        />

        {/* Inner highlight for depth */}
        <View
          style={{
            position: 'absolute',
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
          }}
        />

        {/* Central bright spot */}
        <View
          style={{
            position: 'absolute',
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
          }}
        />
      </Animated.View>
    </View>
  );
};

export default RiseLogo;
