import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, ViewStyle, Dimensions, StyleSheet } from 'react-native';
import { Canvas, Circle } from '@shopify/react-native-skia';
import { useBackground } from '../contexts/BackgroundContext';
import { performanceMonitor } from '../utils/performanceMonitor';

const { width, height } = Dimensions.get('window');

// Dev mode detection
declare const __DEV__: boolean;

// Global function declarations for React Native
declare function requestAnimationFrame(
  callback: (timestamp: number) => void
): number;
declare function cancelAnimationFrame(handle: number): void;

export interface GlassCanvasProps {
  style?: ViewStyle;
  particleCount?: number;
  enabled?: boolean;
  animationType?: 'floating' | 'breathing' | 'swipe' | 'static';
  children?: React.ReactNode;
  // Gesture-responsive properties
  scrollVelocity?: number;
  gestureActive?: boolean;
  gestureX?: number;
  gestureY?: number;
  // Swipe trail properties
  enableSwipeTrails?: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  direction: number;
  opacity: number;
  // Physics for gesture responsiveness
  vx: number; // velocity x
  vy: number; // velocity y
  dragFactor: number; // air resistance
  // Trail specific properties
  isTrailParticle?: boolean;
  lifespan?: number;
  birthTime?: number;
}

// Device capability detection for safe particle counts
const getDeviceCapability = () => {
  const screenPixels = width * height;
  const isHighEnd = screenPixels > 2000000; // ~1440p+
  const isMidRange = screenPixels > 1000000; // ~1080p+

  return {
    maxParticles: isHighEnd ? 12 : isMidRange ? 8 : 5,
    performanceMode: !isHighEnd,
  };
};

export const GlassCanvas: React.FC<GlassCanvasProps> = ({
  style,
  particleCount: requestedCount = 4,
  enabled = true,
  animationType = 'floating',
  children,
  scrollVelocity = 0,
  gestureActive = false,
  gestureX = 0,
  gestureY = 0,
  enableSwipeTrails = false,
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

  // Animated particles with physics
  const [particles, setParticles] = useState<Particle[]>([]);
  const animationFrame = useRef<number>();

  // Swipe trail tracking
  const [trailParticles, setTrailParticles] = useState<Particle[]>([]);
  const lastGesturePos = useRef({ x: gestureX, y: gestureY });
  const trailCounter = useRef(0);

  // Use refs for frequently changing values to avoid useEffect restarts
  const scrollVelocityRef = useRef(scrollVelocity);
  const gestureActiveRef = useRef(gestureActive);
  const gestureXRef = useRef(gestureX);
  const gestureYRef = useRef(gestureY);
  const animationTypeRef = useRef(animationType);

  // Update refs when props change
  scrollVelocityRef.current = scrollVelocity;
  gestureActiveRef.current = gestureActive;
  gestureXRef.current = gestureX;
  gestureYRef.current = gestureY;
  animationTypeRef.current = animationType;

  // Initialize particles
  useEffect(() => {
    if (!isEnabled || !currentGradient.colors.length) {
      setParticles([]);
      return;
    }

    const baseOpacity = animationType === 'breathing' ? 0.2 : 0.15;
    const sizeRange: [number, number] =
      animationType === 'swipe' ? [2, 6] : [4, 12];

    const newParticles = Array.from({ length: safeParticleCount }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * height,
      size:
        Math.random() * ((sizeRange[1] ?? 12) - (sizeRange[0] ?? 4)) +
        (sizeRange[0] ?? 4),
      speed: Math.random() * 0.5 + 0.2,
      direction: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.2 + baseOpacity,
      // Physics properties
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      dragFactor: 0.98 + Math.random() * 0.02,
    }));

    setParticles(newParticles);
  }, [
    safeParticleCount,
    isEnabled,
    currentGradient.colors.length,
    animationType,
  ]);

  // Create swipe trail particles with throttling
  useEffect(() => {
    if (!enableSwipeTrails || !gestureActiveRef.current) return;

    const dx = gestureXRef.current - lastGesturePos.current.x;
    const dy = gestureYRef.current - lastGesturePos.current.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Only create trail particles if finger moved enough
    if (distance > 15) {
      const currentTime = Date.now();
      const newTrailParticle: Particle = {
        id: trailCounter.current++,
        x: gestureXRef.current + (Math.random() - 0.5) * 10, // Slight randomness
        y: gestureYRef.current + (Math.random() - 0.5) * 10,
        size: Math.random() * 3 + 2, // Small trail particles
        speed: 0,
        direction: 0,
        opacity: 0.8,
        vx: dx * 0.1, // Inherit gesture velocity
        vy: dy * 0.1,
        dragFactor: 0.95, // Faster decay for trails
        isTrailParticle: true,
        lifespan: 1000, // 1 second lifespan
        birthTime: currentTime,
      };

      setTrailParticles(prev => [...prev, newTrailParticle].slice(-20)); // Max 20 trail particles
      lastGesturePos.current = { x: gestureXRef.current, y: gestureYRef.current };
    }
  }, [enableSwipeTrails]); // Removed frequently changing dependencies

  // Physics animation loop
  useEffect(() => {
    if (!isEnabled || (particles.length === 0 && trailParticles.length === 0))
      return;

    const animate = () => {
      setParticles(prevParticles =>
        prevParticles.map(particle => {
          let { x, y, vx, vy, dragFactor } = particle;

          // GESTURE RESPONSE: Particles react to touch/swipe
          if (gestureActiveRef.current) {
            const dx = gestureXRef.current - x;
            const dy = gestureYRef.current - y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 100) {
              // Attraction zone
              const force = (0.02 * (100 - distance)) / 100;
              vx += (dx / distance) * force;
              vy += (dy / distance) * force;
            }
          }

          // SCROLL RESPONSE: Particles follow scroll momentum
          if (Math.abs(scrollVelocityRef.current) > 0.1) {
            // Convert scroll velocity to particle movement
            vy += scrollVelocityRef.current * 0.001; // Scale down

            // Add perpendicular drift for natural feel
            vx += (Math.random() - 0.5) * Math.abs(scrollVelocityRef.current) * 0.0005;
          }

          // Apply velocity
          x += vx;
          y += vy;

          // Apply drag/friction
          vx *= dragFactor;
          vy *= dragFactor;

          // Gentle floating motion for breathing animation
          if (animationTypeRef.current === 'breathing') {
            const time = Date.now() * 0.001;
            x += Math.sin(time + particle.id) * 0.1;
            y += Math.cos(time + particle.id * 0.7) * 0.1;
          }

          // Boundary wrapping with smooth transition
          if (x < -particle.size) x = width + particle.size;
          if (x > width + particle.size) x = -particle.size;
          if (y < -particle.size) y = height + particle.size;
          if (y > height + particle.size) y = -particle.size;

          return {
            ...particle,
            x,
            y,
            vx,
            vy,
          };
        })
      );

      // Animate trail particles
      setTrailParticles(prevTrails => {
        const currentTime = Date.now();
        return prevTrails
          .map(particle => {
            const age = currentTime - (particle.birthTime || currentTime);
            const lifeRatio = age / (particle.lifespan || 1000);

            if (lifeRatio >= 1) return null; // Mark for removal

            let { x, y, vx, vy, dragFactor } = particle;

            // Apply velocity and drag
            x += vx;
            y += vy;
            vx *= dragFactor;
            vy *= dragFactor;

            // Fade out over lifespan
            const opacity = particle.opacity * (1 - lifeRatio);

            return {
              ...particle,
              x,
              y,
              vx,
              vy,
              opacity: Math.max(0, opacity),
            };
          })
          .filter((particle): particle is Particle => particle !== null);
      });

      animationFrame.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, [
    isEnabled,
    particles.length,
    trailParticles.length,
    // Removed frequently changing dependencies to prevent useEffect restarts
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
  if (!isEnabled || (particles.length === 0 && trailParticles.length === 0)) {
    return children ? <View style={style}>{children}</View> : null;
  }

  return (
    <View style={style}>
      <Canvas style={styles.canvas}>
        {/* Main particles */}
        {particles.map(particle => (
          <Circle
            key={particle.id}
            cx={particle.x}
            cy={particle.y}
            r={particle.size}
            color={particleColor}
            opacity={
              particle.opacity *
              (gestureActiveRef.current ? 0.9 : 0.8) * // Brighten on gesture
              (Math.abs(scrollVelocityRef.current) > 1 ? 1.1 : 1) // Brighten on fast scroll
            }
          />
        ))}

        {/* Trail particles */}
        {trailParticles.map(particle => (
          <Circle
            key={`trail-${particle.id}`}
            cx={particle.x}
            cy={particle.y}
            r={particle.size}
            color={particleColor}
            opacity={particle.opacity * 0.6} // Trails are more translucent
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
