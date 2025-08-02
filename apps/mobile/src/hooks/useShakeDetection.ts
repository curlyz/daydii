import { useEffect, useRef, useCallback } from 'react';
import { Accelerometer } from 'expo-sensors';
import { Vibration, Platform } from 'react-native';

interface ShakeDetectionOptions {
  threshold?: number;
  debounce?: number;
  onShake: () => void;
}

export const useShakeDetection = ({
  threshold = 1.5, // Shake intensity threshold
  debounce = 1000, // Minimum time between shakes (ms)
  onShake,
}: ShakeDetectionOptions) => {
  const lastShake = useRef(0);
  const subscription = useRef<any>(null);

  const handleAccelerometerData = useCallback(
    ({ x, y, z }: { x: number; y: number; z: number }) => {
      // Calculate total acceleration magnitude
      const acceleration = Math.sqrt(x * x + y * y + z * z);

      // Check if shake threshold is exceeded
      if (acceleration > threshold) {
        const now = Date.now();

        // Debounce to prevent multiple triggers
        if (now - lastShake.current > debounce) {
          lastShake.current = now;

          // Haptic feedback for shake
          if (Platform.OS === 'ios') {
            Vibration.vibrate([10, 50, 10]); // Shake feedback pattern
          } else {
            Vibration.vibrate(100);
          }

          onShake();
        }
      }
    },
    [threshold, debounce, onShake]
  );

  useEffect(() => {
    // Start listening to accelerometer
    subscription.current = Accelerometer.addListener(handleAccelerometerData);

    // Set update interval for better performance
    Accelerometer.setUpdateInterval(100); // 10 times per second

    return () => {
      // Clean up subscription
      if (subscription.current) {
        subscription.current.remove();
      }
    };
  }, [handleAccelerometerData]);

  // Return function to manually trigger shake (for testing)
  const triggerShake = useCallback(() => {
    onShake();
  }, [onShake]);

  return { triggerShake };
};

export default useShakeDetection;
