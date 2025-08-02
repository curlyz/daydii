import React, { useEffect, useRef, useState, useMemo, memo } from 'react';
import { View, ViewStyle, Dimensions } from 'react-native';
import { Canvas, Circle } from '@shopify/react-native-skia';
import {
  useSharedValue,
  withTiming,
  withRepeat,
} from 'react-native-reanimated';
import { useBackground } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';

const { width, height } = Dimensions.get('window');

const canvasStyle = { position: 'absolute' as const, width, height };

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
    maxParticles: isHighEnd ? 20 : isMidRange ? 15 : 10,
    performanceMode: !isHighEnd,
  };
};

export const GlassCanvas: React.FC<GlassCanvasProps> = ({
  style,
  particleCount: requestedCount = 8,
  enabled = true,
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

  // Circuit breaker for performance issues
  useEffect(() => {
    const monitorPerformance = () => {
      const currentTime = Date.now();
      const frameDelta = currentTime - lastFrameTime.current;

      // If frame time > 20ms (below 50fps), increment counter
      if (frameDelta > 20) {
        frameDropCounter.current++;

        // If we drop frames consistently, disable particles
        if (frameDropCounter.current > 10) {
          console.warn(
            '🚨 GlassCanvas: Performance issues detected, disabling particles'
          );
          setIsEnabled(false);
        }
      } else {
        // Reset counter on good performance
        frameDropCounter.current = Math.max(0, frameDropCounter.current - 1);
      }

      lastFrameTime.current = currentTime;
    };

    const interval = setInterval(monitorPerformance, 100);
    return () => clearInterval(interval);
  }, []);

  // Generate particles based on current gradient colors
  const particles = useMemo((): Particle[] => {
    if (!isEnabled || !currentGradient.colors.length) return [];

    return Array.from({ length: safeParticleCount }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 8 + 4, // 4-12px particles
      speed: Math.random() * 0.5 + 0.2, // Very slow movement
      direction: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.3 + 0.1, // Very subtle
    }));
  }, [safeParticleCount, isEnabled, currentGradient.colors.length]);

  // Animation timing values
  const animationTime = useSharedValue(0);
  const breathingPhase = useSharedValue(0);

  // Primary particle color from gradient
  const primaryColor = useMemo(() => {
    const colors = currentGradient.colors;
    return colors[0] || '#FFFFFF';
  }, [currentGradient.colors]);

  // Start animation loops
  useEffect(() => {
    if (!isEnabled) return;

    // Main animation loop
    animationTime.value = withRepeat(
      withTiming(1, { duration: 4000 }),
      -1,
      true
    );

    // Breathing animation for organic feel
    breathingPhase.value = withRepeat(
      withTiming(1, { duration: 3000 }),
      -1,
      true
    );
  }, [isEnabled, animationTime, breathingPhase]);

  // Use a simplified approach without useDerivedValue for individual particles
  // Create static color for particles based on current gradient
  const particleColor = useMemo(() => {
    return primaryColor;
  }, [primaryColor]);

  // Don't render anything if disabled or no particles
  if (!isEnabled || particles.length === 0) {
    return children ? <View style={style}>{children}</View> : null;
  }

  return (
    <View style={style}>
      <Canvas style={canvasStyle}>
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

export default memo(GlassCanvas);
