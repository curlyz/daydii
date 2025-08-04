import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { BackgroundProvider } from './src/contexts/Background.context';
import { ModalNavigationProvider } from './src/contexts/ModalNavigation.context';
import { MusicPlayerProvider } from './src/contexts/MusicPlayer.context';
import SwipeNavigator from './src/navigation/Swipe.navigator';
import ModalNavigator from './src/components/providers/ModalNavigator.provider';
import { db } from './src/db/database';
import { analytics } from './src/services/analytics';
import { SmartAlarmService } from './src/services/database/SmartAlarm.service';
import { ErrorBoundary } from './src/components/utils/ErrorBoundary';
import CrashDetector from './src/components/utils/CrashDetector';
import { logger } from './src/services/logger';
import { debugLogger } from './src/services/debug/DebugLogger.service';
import { TRPCProvider } from './src/providers/TRPCProvider';
import { DebugProvider } from './src/contexts/Debug.context';
import { DebugGestureHandler } from './src/components/debug/DebugGestureHandler';
import { DebugOverlay } from './src/components/debug/DebugOverlay';

// Replace with your actual Clerk publishable key
const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_placeholder';

// Helper function to initialize analytics
const initializeAnalytics = async (): Promise<void> => {
  logger.info('Initializing analytics');
  try {
    await analytics.initialize();
    logger.success('Analytics initialized');

    analytics.track('app_started', {
      platform: 'react-native',
      environment: __DEV__ ? 'development' : 'production',
    });
  } catch (analyticsError) {
    logger.error(
      'Analytics initialization failed, continuing without it',
      analyticsError as Error
    );
    // Continue app initialization even if analytics fails
  }
};

// Helper function to initialize database
const initializeDatabase = async (
  isMounted: boolean,
  setDbError: (error: string) => void
): Promise<boolean> => {
  logger.info('Initializing database');
  try {
    await db.initialize();
    logger.success('Database initialized');
    return true;
  } catch (dbError) {
    logger.error(
      'Database initialization failed - app cannot continue',
      dbError as Error
    );
    if (isMounted) {
      setDbError(`Database failed: ${(dbError as Error).message}`);
    }
    return false;
  }
};

// Helper function to initialize Smart Alarm Service
const initializeSmartAlarmService = async (): Promise<void> => {
  logger.info('Initializing Smart Alarm Service');
  try {
    await SmartAlarmService.initialize();
    logger.success('Smart Alarm Service initialized');
  } catch (notifError) {
    logger.error(
      'Smart Alarm initialization failed, continuing without notifications',
      notifError as Error
    );
    // Continue - app can work without notifications
  }
};

// Helper function to track initialization completion
const trackInitializationComplete = (): void => {
  logger.success('App initialization completed', {
    db_initialized: true,
    analytics_initialized: true,
    notifications_initialized: true,
  });

  try {
    analytics.track('app_initialization_completed', {
      db_initialized: true,
      analytics_initialized: true,
      notifications_initialized: true,
    });
  } catch {
    // Ignore analytics errors at this point
  }
};

// MainAppContent component that renders the app UI based on state
interface MainAppContentProps {
  isLoaded: boolean;
  dbError: string | null;
  isDbInitialized: boolean;
}

const MainAppContent: React.FC<MainAppContentProps> = ({
  isLoaded,
  dbError,
  isDbInitialized,
}) => {
  // Show database error if initialization failed
  if (dbError) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorTitle}>Database Error</Text>
        <Text style={styles.errorText}>{dbError}</Text>
        <Text style={styles.errorSubtext}>
          Please restart the app or contact support if the problem persists.
        </Text>
      </View>
    );
  }

  // Show loading screen while Clerk auth is loading or database is initializing
  if (!isLoaded || !isDbInitialized) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.loadingText}>
          {!isLoaded ? 'Loading authentication...' : 'Initializing app...'}
        </Text>
      </View>
    );
  }

  // Render the main app with all providers
  return (
    <TRPCProvider>
      <DebugProvider>
        <BackgroundProvider>
          <MusicPlayerProvider>
            <ModalNavigationProvider>
              <SwipeNavigator />
              <ModalNavigator />
              <DebugGestureHandler>
                <DebugOverlay />
              </DebugGestureHandler>
            </ModalNavigationProvider>
          </MusicPlayerProvider>
        </BackgroundProvider>
      </DebugProvider>
    </TRPCProvider>
  );
};

// App initialization logic hook
const useAppInitialization = () => {
  const [isDbInitialized, setIsDbInitialized] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const initializeApp = async (isMounted: boolean) => {
    try {
      logger.info('Starting app initialization');

      // Initialize services in sequence
      await initializeAnalytics();

      const dbSuccess = await initializeDatabase(isMounted, setDbError);
      if (!dbSuccess) {
        return; // Stop initialization if database fails
      }

      await initializeSmartAlarmService();

      if (isMounted) {
        setIsDbInitialized(true);
        trackInitializationComplete();
      }
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error('App initialization failed');

      logger.error('App initialization failed', errorObj, {
        stage: 'startup',
      });

      if (isMounted) {
        setDbError(`Startup failed: ${errorObj.message}`);
      }
    }
  };

  const setupInitializationTimeout = (
    isMounted: boolean,
    isDbInitialized: boolean
  ) => {
    return setTimeout(() => {
      if (isMounted && !isDbInitialized) {
        logger.error('App initialization timed out after 30 seconds');
        setDbError('Initialization timed out - please restart the app');
      }
    }, 30000);
  };

  return {
    isDbInitialized,
    dbError,
    initializeApp,
    setupInitializationTimeout,
  };
};

// Main app component that handles authentication state
const MainApp: React.FC = () => {
  const { isLoaded } = useAuth();
  const {
    isDbInitialized,
    dbError,
    initializeApp,
    setupInitializationTimeout,
  } = useAppInitialization();

  // Initialize analytics and database on app start
  useEffect(() => {
    let isMounted = true;

    const initTimeout = setupInitializationTimeout(isMounted, isDbInitialized);

    initializeApp(isMounted).finally(() => {
      clearTimeout(initTimeout);
    });

    return () => {
      isMounted = false;
      clearTimeout(initTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MainAppContent
      isLoaded={isLoaded}
      dbError={dbError}
      isDbInitialized={isDbInitialized}
    />
  );
};

// Global error handling hooks
const useGlobalErrorHandlers = () => {
  // Global unhandled promise rejection handler
  const handleUnhandledRejection = (event: { reason?: unknown } | unknown) => {
    const error =
      typeof event === 'object' && event !== null && 'reason' in event
        ? event.reason
        : event;
    logger.error(
      'Unhandled Promise Rejection',
      error instanceof Error ? error : new Error(String(error))
    );
    debugLogger.critical(
      'system',
      'unhandled_promise_rejection',
      `Unhandled promise rejection: ${error}`,
      {
        timestamp: Date.now(),
        source: 'global_handler',
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      }
    );
  };

  // Global unhandled error handler
  const handleGlobalError = (error: unknown) => {
    logger.error(
      'Global unhandled error',
      error instanceof Error ? error : new Error(String(error))
    );
    debugLogger.critical(
      'system',
      'global_error',
      `Global unhandled error: ${error}`,
      {
        timestamp: Date.now(),
        source: 'global_handler',
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      }
    );
  };

  return { handleUnhandledRejection, handleGlobalError };
};

const setupGlobalErrorHandlers = (
  handleUnhandledRejection: (event: unknown) => void,
  handleGlobalError: (error: unknown) => void
) => {
  if (typeof global === 'undefined') {
    return () => {}; // No cleanup needed
  }

  // @ts-ignore - React Native global error handling
  global.ErrorUtils?.setGlobalHandler?.(handleGlobalError);

  // Promise rejection handler
  const hermesInternal = (
    global as {
      HermesInternal?: {
        getPromiseRejectionTracker?: () => unknown;
        setPromiseRejectionTracker?: (
          handler: (event: unknown) => void
        ) => void;
      };
    }
  ).HermesInternal;
  const originalHandler = hermesInternal?.getPromiseRejectionTracker?.();
  hermesInternal?.setPromiseRejectionTracker?.(handleUnhandledRejection);

  return () => {
    // Restore original handlers
    if (originalHandler && typeof originalHandler === 'function') {
      hermesInternal?.setPromiseRejectionTracker?.(
        originalHandler as (event: unknown) => void
      );
    }
  };
};

export default function App(): React.JSX.Element {
  const { handleUnhandledRejection, handleGlobalError } =
    useGlobalErrorHandlers();

  // Global error handlers
  useEffect(() => {
    return setupGlobalErrorHandlers(
      handleUnhandledRejection,
      handleGlobalError
    );
  }, [handleUnhandledRejection, handleGlobalError]);

  const handleCrashDetected = () => {
    logger.error('Silent crash detected by CrashDetector');
    debugLogger.critical(
      'system',
      'silent_crash_detected',
      'Silent crash detected by CrashDetector - app likely crashed and restarted',
      {
        timestamp: Date.now(),
        source: 'CrashDetector',
        sessionInfo: debugLogger.getSessionSummary(),
      }
    );
  };

  return (
    <ErrorBoundary>
      <CrashDetector onCrashDetected={handleCrashDetected}>
        <ClerkProvider
          publishableKey={CLERK_PUBLISHABLE_KEY}
          tokenCache={tokenCache}
        >
          <MainApp />
        </ClerkProvider>
      </CrashDetector>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#EF4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  errorSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
});
