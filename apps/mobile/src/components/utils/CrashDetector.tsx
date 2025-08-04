import React, { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { logger } from '@/services/logger';

interface CrashDetectorProps {
  children: React.ReactNode;
  onCrashDetected?: () => void;
}

/**
 * Detects silent crashes by monitoring app lifecycle
 * If app goes to background immediately after foreground, likely crashed
 */
export const CrashDetector: React.FC<CrashDetectorProps> = ({
  children,
  onCrashDetected,
}) => {
  const [lastForegroundTime, setLastForegroundTime] = useState<number>(0);
  const [crashCount, setCrashCount] = useState(0);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const now = Date.now();

      if (nextAppState === 'active') {
        setLastForegroundTime(now);
      } else if (nextAppState === 'background') {
        // If app went to background within 2 seconds of foreground, likely crashed
        if (now - lastForegroundTime < 2000 && lastForegroundTime > 0) {
          setCrashCount(prev => prev + 1);
          onCrashDetected?.();
          logger.warn(
            '🚨 Silent crash detected - app backgrounded too quickly'
          );
        }
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, [lastForegroundTime, onCrashDetected]);

  // Reset crash count after successful run
  useEffect(() => {
    const timer = setTimeout(() => {
      if (crashCount > 0) {
        setCrashCount(0);
      }
    }, 10000); // Reset after 10 seconds of stable operation

    return () => clearTimeout(timer);
  }, [crashCount]);

  return <>{children}</>;
};

export default CrashDetector;
