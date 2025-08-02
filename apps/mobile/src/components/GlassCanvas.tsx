import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, ViewStyle, Dimensions, StyleSheet } from 'react-native';
import { Canvas, Circle } from '@shopify/react-native-skia';
import { useBackground } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';

const { width, height } = Dimensions.get('window');

// Dev mode detection
declare const __DEV__: boolean;

export interface GlassCanvasProps {
  style?: ViewStyle;
  particleCount?: number;
  enabled?: boolean;
  animationType?: 'floating' | 'breathing' | 'swipe' | 'static';
  children?: React.ReactNode;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  direction: number;
  opacity: number;
}

// Device capability detection for safe particle counts
const getDeviceCapability = () => {
  const screenPixels = width * height;
  const isHighEnd = screenPixels > 2000000; // ~1440p+
  const isMidRange = screenPixels > 1000000; // ~1080p+

  return {
    maxParticles: isHighEnd ? 12 : isMidRange ? 8 : 5, // Reduced for multiple instances
    performanceMode: !isHighEnd,
  };
};

export const GlassCanvas: React.FC<GlassCanvasProps> = ({
  style,
  particleCount: requestedCount = 4, // Reduced default for multiple instances
  enabled = true,
  animationType = 'floating',
  children,
}) => {
  const { currentGradient } = useBackground();
  const [isEnabled, setIsEnabled] = useState(enabled);
  const deviceCapability = useMemo(() => getDeviceCapability(), []);
  const frameDropCounter = useRef(0);
  const lastFrameTime = useRef(Date.now());

  // Safe particle count based on device capability
  const safeParticleCount = Math.min(
    requestedCount,
    deviceCapability.maxParticles
  );

  // Performance monitoring
  useEffect(() => {
    const animationEndRef = performanceMonitor.trackAnimation('GlassCanvas');

    return () => {
      if (animationEndRef) {
        animationEndRef();
      }
    };
  }, []);

  // Circuit breaker for performance issues - only in dev mode
  useEffect(() => {
    if (!__DEV__) return; // Skip monitoring in production

    const monitorPerformance = () => {
      const currentTime = Date.now();
      const frameDelta = currentTime - lastFrameTime.current;

      // Only warn for severe performance issues (below 15fps)
      if (frameDelta > 67) {
        frameDropCounter.current++;

        // Allow many more frame drops before disabling (60 bad frames over 30 seconds)
        if (frameDropCounter.current > 60) {
          console.warn(
            '🚨 GlassCanvas: Severe performance issues detected, disabling particles'
          );
          setIsEnabled(false);
        }
      } else {
        // Slowly reset counter on good performance
        frameDropCounter.current = Math.max(0, frameDropCounter.current - 0.2);
      }

      lastFrameTime.current = currentTime;
    };

    // Even less frequent monitoring to reduce overhead
    const interval = setInterval(monitorPerformance, 1000);
    return () => clearInterval(interval);
  }, []);

  // Generate particles based on animation type and current state
  const particles = useMemo((): Particle[] => {
    if (!isEnabled || !currentGradient.colors.length) return [];

    const baseOpacity = animationType === 'breathing' ? 0.2 : 0.15;
    const sizeRange: [number, number] =
      animationType === 'swipe' ? [2, 6] : [4, 12];

    return Array.from({ length: safeParticleCount }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * height,
      size:
        Math.random() * ((sizeRange[1] ?? 12) - (sizeRange[0] ?? 4)) +
        (sizeRange[0] ?? 4),
      speed: Math.random() * 0.5 + 0.2,
      direction: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.2 + baseOpacity,
    }));
  }, [
    safeParticleCount,
    isEnabled,
    currentGradient.colors.length,
    animationType,
  ]);

  // Primary particle color from gradient
  const particleColor: string = (() => {
    const firstColor = currentGradient.colors[0];
    if (firstColor && typeof firstColor === 'string') {
      return firstColor;
    }
    // Fallback if first color is undefined or not a string
    return '#FFFFFF';
  })();

  // Don't render anything if disabled or no particles
  if (!isEnabled || particles.length === 0) {
    return children ? <View style={style}>{children}</View> : null;
  }

  return (
    <View style={style}>
      <Canvas style={styles.canvas}>
        {particles.map(particle => (
          <Circle
            key={particle.id}
            cx={particle.x}
            cy={particle.y}
            r={particle.size}
            color={particleColor}
            opacity={particle.opacity * 0.8} // Static opacity with some transparency
          />
        ))}
      </Canvas>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    width,
    height,
  },
});

export default GlassCanvas;
