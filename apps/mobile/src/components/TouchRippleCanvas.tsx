import React, { useRef, useState } from 'react';
import { View, StyleSheet, Dimensions, ViewStyle } from 'react-native';
import { Canvas, Circle } from '@shopify/react-native-skia';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { useSharedValue, runOnJS } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

interface TouchRipple {
  id: number;
  x: number;
  y: number;
  radius: number;
  opacity: number;
  timestamp: number;
}

interface TouchRippleCanvasProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

const TouchRippleCanvas: React.FC<TouchRippleCanvasProps> = ({
  children,
  style,
}) => {
  const [ripples, setRipples] = useState<TouchRipple[]>([]);
  const rippleCounter = useRef(0);

  // Shared values for gesture tracking
  const gestureX = useSharedValue(0);
  const gestureY = useSharedValue(0);

  const addRipple = (x: number, y: number) => {
    const newRipple: TouchRipple = {
      id: rippleCounter.current++,
      x,
      y,
      radius: 0,
      opacity: 0.6,
      timestamp: Date.now(),
    };

    setRipples(current => [...current, newRipple]);

    // Animate ripple expansion
    setTimeout(() => {
      setRipples(current =>
        current.map(ripple =>
          ripple.id === newRipple.id
            ? { ...ripple, radius: 150, opacity: 0 }
            : ripple
        )
      );
    }, 50);

    // Remove ripple after animation
    setTimeout(() => {
      setRipples(current =>
        current.filter(ripple => ripple.id !== newRipple.id)
      );
    }, 800);
  };

  const tapGesture = Gesture.Tap().onStart(event => {
    runOnJS(addRipple)(event.x, event.y);
  });

  const panGesture = Gesture.Pan().onUpdate(event => {
    gestureX.value = event.x;
    gestureY.value = event.y;
    runOnJS(addRipple)(event.x, event.y);
  });

  const combinedGesture = Gesture.Race(tapGesture, panGesture);

  return (
    <GestureHandlerRootView>
      <View style={[styles.container, style]}>
        <GestureDetector gesture={combinedGesture}>
          <View style={styles.container}>
            {/* Background Canvas with Ripples */}
            <Canvas style={styles.canvas} pointerEvents="none">
              {ripples.map(ripple => (
                <React.Fragment key={ripple.id}>
                  <Circle
                    cx={ripple.x}
                    cy={ripple.y}
                    r={ripple.radius}
                    color={`rgba(255, 255, 255, ${ripple.opacity * 0.2})`}
                  />
                </React.Fragment>
              ))}
            </Canvas>

            {/* Content */}
            {children}
          </View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  canvas: {
    position: 'absolute',
    width,
    height: '100%',
    zIndex: 0,
  },
});

export default TouchRippleCanvas;
