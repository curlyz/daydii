import React, { createContext, useContext, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { View, StyleSheet } from 'react-native';
import { runOnJS } from 'react-native-reanimated';
// GlassCanvas removed - Skia dependency eliminated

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
          {/* Swipe trail visual effects removed with Skia dependency */}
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
  // canvas styles removed with Skia dependency
});

export default SwipeTrailProvider;
