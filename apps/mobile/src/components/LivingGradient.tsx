import React, { useEffect, useRef, useMemo, useState } from 'react';
import { Animated, ViewStyle, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedBackgroundGradient } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';

interface LivingGradientProps {
  gradient: AnimatedBackgroundGradient;
  style?: ViewStyle;
}

const LivingGradient: React.FC<LivingGradientProps> = ({ gradient, style }) => {
  const animationEndRef = useRef<(() => void) | null>(null);
  // Animation values for organic movement
  const rotationAnim = useRef(new Animated.Value(0)).current;
  const offsetAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Value tracking refs to avoid accessing private _value
  const rotationValueRef = useRef(0);
  const offsetValueRef = useRef(0);

  // State for current gradient positions (updated by animation listeners)
  const [animatedStart, setAnimatedStart] = useState(
    gradient.start || { x: 0, y: 0 }
  );
  const [animatedEnd, setAnimatedEnd] = useState(
    gradient.end || { x: 0, y: 1 }
  );

  // Create looping animations based on type
  useEffect(() => {
    if (!gradient.isLiving || !gradient.animationType) return;

    // Track animation performance
    animationEndRef.current = performanceMonitor.trackAnimation(
      `LivingGradient-${gradient.animationType}`
    );

    const createAnimation = () => {
      switch (gradient.animationType) {
        case 'heartbeat':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(scaleAnim, {
                toValue: 1.03,
                duration: 800,
                useNativeDriver: false,
              }),
              Animated.timing(scaleAnim, {
                toValue: 0.98,
                duration: 400,
                useNativeDriver: false,
              }),
              Animated.timing(scaleAnim, {
                toValue: 1.01,
                duration: 600,
                useNativeDriver: false,
              }),
              Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 1200,
                useNativeDriver: false,
              }),
            ])
          );

        case 'breathing':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(offsetAnim, {
                toValue: 0.15,
                duration: 3000,
                useNativeDriver: false,
              }),
              Animated.timing(offsetAnim, {
                toValue: -0.1,
                duration: 2500,
                useNativeDriver: false,
              }),
            ])
          );

        case 'wave':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(offsetAnim, {
                toValue: 0.2,
                duration: 2500,
                useNativeDriver: false,
              }),
              Animated.timing(offsetAnim, {
                toValue: -0.15,
                duration: 2000,
                useNativeDriver: false,
              }),
              Animated.timing(offsetAnim, {
                toValue: 0,
                duration: 1500,
                useNativeDriver: false,
              }),
            ])
          );

        case 'wind':
          return Animated.loop(
            Animated.sequence([
              Animated.timing(rotationAnim, {
                toValue: 1,
                duration: 4000,
                useNativeDriver: false,
              }),
              Animated.timing(rotationAnim, {
                toValue: -0.7,
                duration: 3500,
                useNativeDriver: false,
              }),
              Animated.timing(rotationAnim, {
                toValue: 0,
                duration: 2500,
                useNativeDriver: false,
              }),
            ])
          );

        default:
          return null;
      }
    };

    const animation = createAnimation();
    if (animation) {
      animation.start();
    }

    return () => {
      if (animation) {
        animation.stop();
      }
      // End animation performance tracking
      if (animationEndRef.current) {
        animationEndRef.current();
        animationEndRef.current = null;
      }
    };
  }, [
    gradient.animationType,
    gradient.isLiving,
    scaleAnim,
    offsetAnim,
    rotationAnim,
  ]);

  // Update gradient positions based on animation values using listeners
  useEffect(() => {
    if (!gradient.isLiving || !gradient.start || !gradient.end) {
      setAnimatedStart(gradient.start || { x: 0, y: 0 });
      setAnimatedEnd(gradient.end || { x: 0, y: 1 });
      return;
    }

    const updatePositions = () => {
      // Use refs to track current values instead of accessing private _value
      const rotationValue = rotationValueRef.current;
      const offsetValue = offsetValueRef.current;

      const baseStartX = gradient.start!.x || 0;
      const baseStartY = gradient.start!.y || 0;
      const baseEndX = gradient.end!.x || 1;
      const baseEndY = gradient.end!.y || 1;

      // Calculate new positions based on animation values
      const newStart = {
        x: Math.max(0, Math.min(1, baseStartX + rotationValue * 0.2)),
        y: Math.max(0, Math.min(1, baseStartY + offsetValue * 0.15)),
      };

      const newEnd = {
        x: Math.max(0, Math.min(1, baseEndX - rotationValue * 0.15)),
        y: Math.max(0, Math.min(1, baseEndY - offsetValue * 0.1)),
      };

      setAnimatedStart(newStart);
      setAnimatedEnd(newEnd);
    };

    // Initial position update
    updatePositions();

    // Add listeners to update positions when animations change
    const rotationListener = rotationAnim.addListener(({ value }) => {
      rotationValueRef.current = value;
      updatePositions();
    });
    const offsetListener = offsetAnim.addListener(({ value }) => {
      offsetValueRef.current = value;
      updatePositions();
    });

    return () => {
      rotationAnim.removeListener(rotationListener);
      offsetAnim.removeListener(offsetListener);
    };
  }, [
    gradient.isLiving,
    gradient.start,
    gradient.end,
    rotationAnim,
    offsetAnim,
  ]);

  // Color transition animation for smooth changes
  const colorAnimatedStyle = useMemo(() => {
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

  // If no animation in progress, render single living gradient
  if (!gradient.animationProgress || !gradient.previousColors) {
    return (
      <LinearGradient
        colors={
          gradient.colors as unknown as readonly [
            ColorValue,
            ColorValue,
            ...ColorValue[],
          ]
        }
        start={animatedStart}
        end={animatedEnd}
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
          gradient.previousColors as unknown as readonly [
            ColorValue,
            ColorValue,
            ...ColorValue[],
          ]
        }
        start={animatedStart}
        end={animatedEnd}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
        }}
      />
      {/* New gradient (animated overlay) */}
      <Animated.View style={[colorAnimatedStyle, { flex: 1 }]}>
        <LinearGradient
          colors={
            gradient.colors as readonly [
              ColorValue,
              ColorValue,
              ...ColorValue[],
            ]
          }
          start={animatedStart}
          end={animatedEnd}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default LivingGradient;
