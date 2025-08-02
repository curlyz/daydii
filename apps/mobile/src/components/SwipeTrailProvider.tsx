import React, { createContext, useContext, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { View, Dimensions, StyleSheet } from 'react-native';
import { runOnJS } from 'react-native-reanimated';
import { GlassCanvas } from './GlassCanvas';

const { width, height } = Dimensions.get('window');

interface SwipeTrailContextType {
  gestureActive: boolean;
  gestureX: number;
  gestureY: number;
}

const SwipeTrailContext = createContext<SwipeTrailContextType>({
  gestureActive: false,
  gestureX: 0,
  gestureY: 0,
});

export const useSwipeTrail = () => useContext(SwipeTrailContext);

interface SwipeTrailProviderProps {
  children: React.ReactNode;
  enabled?: boolean;
}

export const SwipeTrailProvider: React.FC<SwipeTrailProviderProps> = ({
  children,
  enabled = true,
}) => {
  const [gestureActive, setGestureActive] = useState(false);
  const [gestureX, setGestureX] = useState(0);
  const [gestureY, setGestureY] = useState(0);

  const panGesture = Gesture.Pan()
    .onStart(event => {
      runOnJS(setGestureActive)(true);
      runOnJS(setGestureX)(event.x);
      runOnJS(setGestureY)(event.y);
    })
    .onUpdate(event => {
      runOnJS(setGestureX)(event.x);
      runOnJS(setGestureY)(event.y);
    })
    .onEnd(() => {
      runOnJS(setGestureActive)(false);
    })
    .onFinalize(() => {
      runOnJS(setGestureActive)(false);
    });

  const contextValue = {
    gestureActive,
    gestureX,
    gestureY,
  };

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <SwipeTrailContext.Provider value={contextValue}>
      <GestureDetector gesture={panGesture}>
        <View style={styles.container}>
          {/* Global swipe trail canvas */}
          <GlassCanvas
            style={[styles.canvas, styles.canvasDimensions]}
            particleCount={0} // No regular particles
            enabled={enabled}
            gestureActive={gestureActive}
            gestureX={gestureX}
            gestureY={gestureY}
            enableSwipeTrails={true}
            animationType="swipe"
          />
          {children}
        </View>
      </GestureDetector>
    </SwipeTrailContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  canvas: {
    position: 'absolute',
    zIndex: 100, // Above most content but below modals
    pointerEvents: 'none',
  },
  canvasDimensions: {
    width,
    height,
  },
});

export default SwipeTrailProvider;
