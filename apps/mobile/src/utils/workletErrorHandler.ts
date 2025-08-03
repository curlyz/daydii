import { runOnJS, SharedValue } from 'react-native-reanimated';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';

/**
 * Safe worklet wrapper that catches errors and reports them to JS thread
 */
export const safeWorklet = (
  fn: () => void,
  errorHandler?: (error: string) => void
) => {
  'worklet';
  try {
    fn();
  } catch (error) {
    // Report error back to JS thread
    if (errorHandler) {
      runOnJS(errorHandler)(String(error));
    } else {
      runOnJS(console.error)('Worklet error:', String(error));
    }
  }
};

/**
 * Safe animated scroll handler
 */
export const createSafeScrollHandler = (
  handler: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
) => {
  return (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    'worklet';
    safeWorklet(
      () => {
        handler(event);
      },
      error => {
        runOnJS(console.error)('Scroll handler error:', error);
      }
    );
  };
};

/**
 * Safe shared value updater
 */
export const safeUpdateSharedValue = <T>(
  sharedValue: SharedValue<T>,
  newValue: T,
  errorHandler?: (error: string) => void
) => {
  'worklet';
  safeWorklet(() => {
    sharedValue.value = newValue;
  }, errorHandler);
};
