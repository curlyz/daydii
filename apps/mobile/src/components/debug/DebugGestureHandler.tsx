import React, { ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDebug } from '@/contexts/Debug.context';

interface DebugGestureHandlerProps {
  children: ReactNode;
}

export const DebugGestureHandler = ({ children }: DebugGestureHandlerProps) => {
  const { toggleDebugMode } = useDebug();

  const tapGesture = Gesture.Tap()
    .numberOfTaps(1)
    .minPointers(3)
    .onEnd(() => {
      toggleDebugMode();
    });

  return (
    <GestureDetector gesture={tapGesture}>
      <View style={styles.container}>{children}</View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
