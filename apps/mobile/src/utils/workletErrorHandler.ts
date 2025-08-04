import { runOnJS, SharedValue } from 'react-native-reanimated';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { logger } from '@/services/logger';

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
      runOnJS((msg: string) => logger.error('Worklet error', new Error(msg)))(
        String(error)
      );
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
        runOnJS((msg: string) =>
          logger.error('Scroll handler error', new Error(msg))
        )(error);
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
